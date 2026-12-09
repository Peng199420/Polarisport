<?php

declare(strict_types=1);

$environmentPath = '/www/.env';
$installationLog = '/deploy-private/install.log';
$accessPath = '/deploy-private/access.json';
$siteUrl = getenv('DEPLOY_SITE_URL') ?: 'https://xg20m.mypeng.top:8469';

$environment = file_get_contents($environmentPath);
if (!preg_match('/^INSTALLED=(1|true)$/m', $environment)) {
    throw new RuntimeException('Complete xboard:install before finalizing deployment.');
}

$overrides = [
    'APP_ENV' => 'production',
    'APP_DEBUG' => 'false',
    'APP_URL' => $siteUrl,
    'CACHE_DRIVER' => 'redis',
    'QUEUE_CONNECTION' => 'redis',
    'SESSION_DRIVER' => 'redis',
    'SESSION_SECURE_COOKIE' => 'true',
    'MAIL_DRIVER' => 'log',
];

foreach ($overrides as $key => $value) {
    $pattern = '/^' . preg_quote($key, '/') . '=.*$/m';
    $line = $key . '=' . $value;
    $environment = preg_match($pattern, $environment)
        ? preg_replace($pattern, $line, $environment)
        : rtrim($environment) . "\n" . $line . "\n";
}

file_put_contents($environmentPath, $environment);

require '/www/vendor/autoload.php';
$app = require '/www/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

admin_setting([
    'app_name' => 'Xboard',
    'app_url' => $siteUrl,
    'frontend_theme' => 'Xboard',
]);

app(App\Services\ThemeService::class)->switch('Xboard');
Illuminate\Support\Facades\Artisan::call('view:clear');

$securePath = admin_setting('secure_path', hash('crc32b', config('app.key')));
$log = file_get_contents($installationLog);
if (!preg_match('/管理员邮箱：([^\r\n]+)/u', $log, $email)
    || !preg_match('/管理员密码：([^\r\n]+)/u', $log, $password)) {
    throw new RuntimeException('Administrator credentials are missing from the installation log.');
}

$access = [
    'site_url' => $siteUrl,
    'admin_url' => $siteUrl . '/' . $securePath,
    'email' => trim($email[1]),
    'password' => trim($password[1]),
    'server_directory' => '/opt/xboard',
];

file_put_contents(
    $accessPath,
    json_encode($access, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n"
);
chmod($accessPath, 0600);

echo 'Deployment configured. Administrator path /' . $securePath . PHP_EOL;
