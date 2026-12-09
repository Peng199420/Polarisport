<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class DeploymentUpdateService
{
    private function directory(): string
    {
        return storage_path('app/updates');
    }

    public function check(): array
    {
        $current = config('polarisport.revision', '');
        $info = [
            'has_update' => false,
            'is_local_newer' => false,
            'latest_version' => substr($current, 0, 7) ?: 'unknown',
            'current_version' => substr($current, 0, 7) ?: 'unknown',
            'update_logs' => [],
            'download_url' => '',
            'published_at' => '',
            'author' => '',
        ];
        $repository = config('polarisport.repository');
        $response = Http::acceptJson()->withUserAgent('Polarisport-Update-Checker')
            ->connectTimeout(5)->timeout(15)
            ->get("https://api.github.com/repos/{$repository}/releases/latest");
        if ($response->status() === 404) {
            Cache::put(UpdateService::CACHE_LAST_CHECK, now()->timestamp, now()->addDays(30));
            return $info;
        }
        $response->throw();
        $release = $response->json();
        if (!empty($release['draft']) || !empty($release['prerelease'])
            || !preg_match('/^deploy-([a-f0-9]{40})$/', $release['tag_name'] ?? '', $matches)) {
            throw new RuntimeException('发布版本信息无效，请检查 GitHub 发布流程。');
        }
        $revision = $matches[1];
        $info['revision'] = $revision;
        $info['has_update'] = $revision !== $current;
        $info['latest_version'] = substr($revision, 0, 7);
        $info['download_url'] = "https://github.com/{$repository}/releases/tag/deploy-{$revision}";
        $info['published_at'] = $release['published_at'] ?? '';
        $info['author'] = $release['author']['login'] ?? '';
        if ($info['has_update']) {
            $info['update_logs'][] = [
                'version' => $info['latest_version'],
                'message' => mb_substr($release['body'] ?? 'Polarisport 网站更新', 0, 6000),
                'author' => $info['author'],
                'date' => $info['published_at'],
                'is_local' => false,
            ];
        }
        $status = $this->readStatus();
        $info['deployment_status'] = $status;
        $info['update_pending'] = is_file($this->directory() . '/request.json')
            || ($status['state'] ?? '') === 'running';
        Cache::put(UpdateService::CACHE_LAST_CHECK, now()->timestamp, now()->addDays(30));
        Cache::put(UpdateService::CACHE_UPDATE_INFO, $info, now()->addHours(24));
        return $info;
    }

    public function request(): array
    {
        try {
            return Cache::lock('POLARISPORT_UPDATE_QUEUE', 60)->block(3, function () {
                $info = $this->check();
                if (!$info['has_update']) {
                    return ['success' => false, 'message' => '当前已是最新发布版本。'];
                }
                $directory = $this->directory();
                $heartbeat = $directory . '/worker.json';
                clearstatcache();
                if (!is_file($heartbeat) || time() - filemtime($heartbeat) > 180) {
                    return ['success' => false, 'message' => '服务器更新服务尚未就绪，请联系管理员检查 polarisport-update 定时任务。'];
                }
                if ($info['update_pending']) {
                    return ['success' => false, 'message' => '更新正在排队或执行，请稍后查看。'];
                }
                $temporary = tempnam($directory, '.request-');
                if ($temporary === false) {
                    throw new RuntimeException('无法写入更新请求。');
                }
                try {
                    $json = json_encode([
                        'id' => bin2hex(random_bytes(16)),
                        'revision' => $info['revision'],
                        'requested_at' => now()->toIso8601String(),
                    ], JSON_THROW_ON_ERROR);
                    if (file_put_contents($temporary, $json) !== strlen($json)) {
                        throw new RuntimeException('更新请求写入失败。');
                    }
                    chmod($temporary, 0600);
                    if (!rename($temporary, $directory . '/request.json')) {
                        throw new RuntimeException('无法提交更新请求。');
                    }
                } finally {
                    if (is_file($temporary)) {
                        unlink($temporary);
                    }
                }
                return [
                    'success' => true,
                    'message' => '更新已提交，服务器将在一分钟内备份数据并安装。更新期间网站会短暂重启，完成后请刷新页面。',
                    'version' => $info['latest_version'],
                    'update_info' => [
                        'from_version' => $info['current_version'],
                        'to_version' => $info['latest_version'],
                        'update_logs' => array_column($info['update_logs'], 'message'),
                        'author' => $info['author'],
                        'published_at' => $info['published_at'],
                    ],
                ];
            });
        } catch (\Throwable $error) {
            report($error);
            return ['success' => false, 'message' => '更新请求失败，请检查网络、GitHub 发布状态和服务器日志。'];
        }
    }

    private function readStatus(): array
    {
        clearstatcache();
        $file = $this->directory() . '/status.json';
        if (!is_file($file)) {
            return [];
        }
        $status = json_decode(file_get_contents($file), true);
        return is_array($status) ? $status : [];
    }
}
