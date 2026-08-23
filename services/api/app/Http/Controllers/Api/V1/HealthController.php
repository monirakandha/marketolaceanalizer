<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * HealthController
 *
 * GET /api/v1/health — Public endpoint, no authentication required.
 *
 * SECURITY RULES:
 *  - NEVER expose PHP config values, paths, credentials, or tokens
 *  - NEVER expose the database hostname, username, or schema name
 *  - Only return boolean pass/fail per check
 *  - Return HTTP 200 when all checks pass, 503 when any check fails
 */
class HealthController extends Controller
{
    public function check(): JsonResponse
    {
        $checks = [];
        $allOk  = true;

        // ─── PHP Version ─────────────────────────────────────────────────
        $checks['php'] = PHP_MAJOR_VERSION >= 8 && PHP_MINOR_VERSION >= 2;

        // ─── Database Connectivity ────────────────────────────────────────
        try {
            DB::select('SELECT 1');
            $checks['database'] = true;
        } catch (\Throwable) {
            $checks['database'] = false;
        }

        // ─── Cache Read/Write ─────────────────────────────────────────────
        try {
            $token = 'health_check_' . time();
            Cache::put($token, '1', 10);
            $checks['cache'] = Cache::get($token) === '1';
            Cache::forget($token);
        } catch (\Throwable) {
            $checks['cache'] = false;
        }

        // ─── Filesystem / Storage Write ───────────────────────────────────
        try {
            $path = 'health_check_' . time() . '.tmp';
            Storage::put($path, '1');
            $checks['filesystem'] = Storage::exists($path);
            Storage::delete($path);
        } catch (\Throwable) {
            $checks['filesystem'] = false;
        }

        // ─── App Key Set ──────────────────────────────────────────────────
        // Only expose whether it is set — never the value itself
        $checks['app_key'] = !empty(config('app.key'));

        // Compute overall status
        foreach ($checks as $result) {
            if ($result === false) {
                $allOk = false;
                break;
            }
        }

        $status = $allOk ? 'ok' : 'degraded';

        return response()->json(
            ['status' => $status] + $checks,
            $allOk ? 200 : 503
        );
    }
}
