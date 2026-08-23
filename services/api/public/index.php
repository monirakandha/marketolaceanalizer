<?php

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

/*
|--------------------------------------------------------------------------
| MarketRank AI — Public Entry Point
|--------------------------------------------------------------------------
|
| On cPanel, this file lives at: public_html/api/index.php
| and points back to the Laravel app in /home/USER/marketrank-backend/
|
| NEVER expose .env, storage, or vendor through this directory.
|
*/

// Determine base path
if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
    require $maintenance;
}

require __DIR__.'/../vendor/autoload.php';

$app = require_once __DIR__.'/../bootstrap/app.php';

$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);

$response = $kernel->handle(
    $request = Request::capture()
)->send();

$kernel->terminate($request, $response);
