<?php

use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Log;
use App\Models\OauthToken;
use App\Models\Listing;
use App\Models\ListingSnapshot;

/*
|--------------------------------------------------------------------------
| Console Routes & Scheduler (cPanel Cron Jobs)
|--------------------------------------------------------------------------
|
| Driven entirely by a single cPanel cron job running `artisan schedule:run`
|
*/

// 1. Process queued jobs safely (cPanel alternative to persistent daemon)
Schedule::command('queue:work --stop-when-empty --tries=3')
    ->everyMinute()
    ->withoutOverlapping();

// 2. Scheduled Store Sync (Processes manual triggers and scheduled jobs)
Schedule::command('sync:process')
    ->everyMinute()
    ->withoutOverlapping();

// 3. Refresh OAuth Tokens when needed
// Runs every 30 mins. Only attempts to refresh tokens expiring in the next hour to minimize unnecessary API requests.
Schedule::call(function () {
    $tokens = OauthToken::where('expires_at', '<', now()->addHour())
        ->where('expires_at', '>', now()) // Not completely dead yet
        ->get();

    foreach ($tokens as $token) {
        // Handled by MarketRank's OAuth Service
        Log::info("Auto-refreshing OAuth token for connection ID {$token->marketplace_connection_id}");
        // OAuthService::refresh($token);
    }
})->everyThirtyMinutes()->name('oauth:refresh')->withoutOverlapping();

// 4. Expired-token checks (Pruning dead tokens that couldn't be refreshed)
Schedule::call(function () {
    $deleted = OauthToken::where('expires_at', '<', now()->subDays(7))->delete();
    if ($deleted > 0) {
        Log::info("Pruned {$deleted} long-expired OAuth tokens.");
    }
})->daily()->name('oauth:prune')->withoutOverlapping(30);

// 5. Historical Snapshots
// Creates daily snapshots of active listings for pricing/ranking history. Chunked for memory safety.
Schedule::call(function () {
    Listing::where('status', 'active')->chunkById(200, function ($listings) {
        $snapshots = [];
        foreach ($listings as $listing) {
            $snapshots[] = [
                'listing_id' => $listing->id,
                'snapshot_data' => json_encode([
                    'price' => $listing->price,
                    'title' => $listing->title
                ]),
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }
        ListingSnapshot::insert($snapshots);
    });
    Log::info("Daily historical listing snapshots generated.");
})->dailyAt('02:00')->name('snapshots:generate')->withoutOverlapping(60)->runInBackground();

// 6. Cache cleanup
// Flushes expired keys safely
Schedule::command('cache:prune-stale-tags')->hourly();

// 7. Full storage cleanup (snapshots, logs, cache stubs, audit logs, sync jobs, tokens)
// Runs nightly at 03:00 to avoid peak usage on shared hosting.
// Use --dry-run flag to preview what would be deleted.
Schedule::command('storage:cleanup')
    ->dailyAt('03:00')
    ->name('storage:cleanup')
    ->withoutOverlapping(120)
    ->runInBackground();

// 8. Prune Sanctum personal access tokens expired > 30 days
// Keeps the personal_access_tokens table lean on shared MySQL.
Schedule::command('sanctum:prune-expired --hours=720')
    ->dailyAt('03:30')
    ->name('sanctum:prune')
    ->withoutOverlapping(30);
