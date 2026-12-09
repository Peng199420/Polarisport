<?php

require '/www/vendor/autoload.php';
$app = require '/www/bootstrap/app.php';
$temporary = sys_get_temp_dir() . '/polarisport-test-' . bin2hex(random_bytes(8));
mkdir($temporary . '/app/updates', 0770, true);
$app->useStoragePath($temporary);
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Services\DeploymentUpdateService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

function verify(bool $value, string $message): void
{
    if (!$value) {
        throw new RuntimeException($message);
    }
}

config(['cache.default' => 'array', 'polarisport.revision' => str_repeat('a', 40)]);
$service = new DeploymentUpdateService();
$url = 'https://api.github.com/repos/Peng199420/Polarisport/releases/latest';
$revision = str_repeat('b', 40);
$release = [
    'tag_name' => 'deploy-' . $revision,
    'draft' => false,
    'prerelease' => false,
    'body' => 'Website update',
    'published_at' => '2026-12-09T00:00:00Z',
    'author' => ['login' => 'Polarisport'],
];
Http::preventStrayRequests();
$responseStatus = 404;
Http::fake(function ($request) use (&$release, &$responseStatus, $url) {
    verify($request->url() === $url, 'Updates must use the website repository');
    return Http::response($release, $responseStatus);
});
verify(!$service->check()['has_update'], 'No release should mean no update');
$responseStatus = 200;
verify($service->check()['has_update'], 'Published revision should be available');
verify(!$service->request()['success'], 'Missing worker must prevent queueing');
touch($temporary . '/app/updates/worker.json');
$queued = $service->request();
verify($queued['success'], 'Healthy worker should accept an update');
$request = json_decode(file_get_contents($temporary . '/app/updates/request.json'), true);
verify($request['revision'] === $revision, 'Queue must contain the exact published revision');
verify((bool) preg_match('/^[a-f0-9]{32}$/', $request['id']), 'Request ID must be valid');
verify(!$service->request()['success'], 'Concurrent requests must be rejected');
unlink($temporary . '/app/updates/request.json');
file_put_contents($temporary . '/app/updates/status.json', json_encode(['state' => 'running']));
verify(!$service->request()['success'], 'A running update must reject another request');
unlink($temporary . '/app/updates/status.json');
touch($temporary . '/app/updates/worker.json', time() - 181);
clearstatcache();
verify(!$service->request()['success'], 'A stale worker must prevent queueing');
config(['polarisport.revision' => $revision]);
verify(!$service->check()['has_update'], 'Installed release should be current');
verify(!$service->request()['success'], 'Current release must not be requeued');
$release['tag_name'] = 'deploy-../../unsafe';
$invalidRejected = false;
try {
    $service->check();
} catch (RuntimeException $error) {
    $invalidRejected = true;
}
verify($invalidRejected, 'Invalid release must be rejected');
$routes = collect($app['router']->getRoutes()->getRoutes());
foreach (['check', 'execute'] as $action) {
    $route = $routes->first(fn ($route) => str_ends_with($route->uri(), '/update/' . $action));
    verify($route !== null, 'Administration update route must be registered');
    verify(in_array('admin', $route->gatherMiddleware(), true), 'Update routes must require administration authentication');
}
Illuminate\Support\Facades\File::deleteDirectory($temporary);
Cache::flush();
echo "Deployment updates passed: release checking, exact revision, queue locking, worker heartbeat and invalid tags.\n";
