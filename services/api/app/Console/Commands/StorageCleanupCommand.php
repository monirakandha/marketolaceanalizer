<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\File;

/**
 * storage:cleanup
 *
 * Cleans up expired/stale data that would bloat a shared cPanel host:
 *  - Expired file cache entries
 *  - Old listing snapshots (beyond retention window)
 *  - Expired provider cache rows
 *  - Old audit logs (beyond retention)
 *  - Stale Sanctum personal access tokens (> 30 days)
 *  - Oversized log files (truncate, not delete)
 *  - Old sync job records
 */
class StorageCleanupCommand extends Command
{
    protected $signature = 'storage:cleanup {--dry-run : Show what would be deleted without deleting}';
    protected $description = 'Clean expired caches, logs, and temporary data for cPanel shared hosting';

    private bool $dryRun = false;
    private array $report = [];

    public function handle(): int
    {
        $this->dryRun = (bool) $this->option('dry-run');

        if ($this->dryRun) {
            $this->warn('DRY RUN mode — no data will be deleted.');
        }

        $this->info('Starting storage cleanup...');

        $this->pruneSanctumTokens();
        $this->pruneListingSnapshots();
        $this->pruneProviderCache();
        $this->pruneAuditLogs();
        $this->pruneSyncJobs();
        $this->pruneFileCacheStubs();
        $this->manageLogs();

        $this->printReport();

        Log::info('storage:cleanup completed', $this->report);

        return Command::SUCCESS;
    }

    /*
    |--------------------------------------------------------------------------
    | 1. Sanctum Personal Access Tokens (> 30 days old)
    |--------------------------------------------------------------------------
    */
    private function pruneSanctumTokens(): void
    {
        $cutoff = now()->subDays(30);
        $query  = DB::table('personal_access_tokens')->where('created_at', '<', $cutoff);
        $count  = $query->count();

        if (!$this->dryRun && $count > 0) {
            $query->delete();
        }

        $this->record('sanctum_tokens_pruned', $count);
    }

    /*
    |--------------------------------------------------------------------------
    | 2. Listing Snapshots (keep only last N days)
    |--------------------------------------------------------------------------
    | We keep snapshots for the configured window (default: 90 days).
    | Anything older is analytics we no longer need at row level.
    */
    private function pruneListingSnapshots(): void
    {
        $days   = (int) config('marketrank.snapshot_retention_days', 90);
        $cutoff = now()->subDays($days);

        $count = DB::table('listing_snapshots')->where('created_at', '<', $cutoff)->count();

        if (!$this->dryRun && $count > 0) {
            // Delete in chunks to avoid timeout on shared hosting
            while (DB::table('listing_snapshots')
                ->where('created_at', '<', $cutoff)
                ->limit(500)
                ->delete()) {
                usleep(200_000); // 200ms pause — be nice to the shared DB
            }
        }

        $this->record('listing_snapshots_pruned', $count);
    }

    /*
    |--------------------------------------------------------------------------
    | 3. Provider Cache DB rows (expired)
    |--------------------------------------------------------------------------
    */
    private function pruneProviderCache(): void
    {
        if (!DB::getSchemaBuilder()->hasTable('provider_caches')) {
            return;
        }

        $count = DB::table('provider_caches')
            ->where('expires_at', '<', now())
            ->count();

        if (!$this->dryRun && $count > 0) {
            DB::table('provider_caches')
                ->where('expires_at', '<', now())
                ->delete();
        }

        $this->record('provider_cache_rows_pruned', $count);
    }

    /*
    |--------------------------------------------------------------------------
    | 4. Audit Logs (keep only last N days)
    |--------------------------------------------------------------------------
    */
    private function pruneAuditLogs(): void
    {
        if (!DB::getSchemaBuilder()->hasTable('audit_logs')) {
            return;
        }

        $days   = (int) config('marketrank.audit_log_retention_days', 90);
        $cutoff = now()->subDays($days);
        $count  = DB::table('audit_logs')->where('created_at', '<', $cutoff)->count();

        if (!$this->dryRun && $count > 0) {
            DB::table('audit_logs')->where('created_at', '<', $cutoff)->delete();
        }

        $this->record('audit_logs_pruned', $count);
    }

    /*
    |--------------------------------------------------------------------------
    | 5. Sync Jobs (completed/failed, older than N days)
    |--------------------------------------------------------------------------
    */
    private function pruneSyncJobs(): void
    {
        if (!DB::getSchemaBuilder()->hasTable('sync_jobs')) {
            return;
        }

        $cutoff = now()->subDays(14);
        $count  = DB::table('sync_jobs')
            ->whereIn('status', ['completed', 'failed'])
            ->where('updated_at', '<', $cutoff)
            ->count();

        if (!$this->dryRun && $count > 0) {
            DB::table('sync_jobs')
                ->whereIn('status', ['completed', 'failed'])
                ->where('updated_at', '<', $cutoff)
                ->delete();
        }

        $this->record('sync_jobs_pruned', $count);
    }

    /*
    |--------------------------------------------------------------------------
    | 6. Stale File-Cache Stub Files (Laravel file cache expired entries)
    |--------------------------------------------------------------------------
    | Laravel file cache does not auto-delete expired files.
    | This removes stubs where the cached TTL has elapsed.
    */
    private function pruneFileCacheStubs(): void
    {
        $cachePath = storage_path('framework/cache/data');
        if (!File::isDirectory($cachePath)) {
            return;
        }

        $pruned = 0;
        $files  = File::allFiles($cachePath);

        foreach ($files as $file) {
            try {
                $contents = file_get_contents($file->getPathname());
                if ($contents === false) continue;

                // Laravel file cache stores expiry as a Unix timestamp in the first 10 bytes
                $expiry = (int) substr($contents, 0, 10);
                if ($expiry !== 0 && $expiry < time()) {
                    if (!$this->dryRun) {
                        File::delete($file->getPathname());
                    }
                    $pruned++;
                }
            } catch (\Exception) {
                // Silently skip unreadable files
            }
        }

        $this->record('file_cache_stubs_pruned', $pruned);
    }

    /*
    |--------------------------------------------------------------------------
    | 7. Log File Management (do not let logs grow without bound)
    |--------------------------------------------------------------------------
    | We rotate by keeping only N days of log data, and truncate files that
    | have grown beyond a size threshold.
    */
    private function manageLogs(): void
    {
        $maxDays     = (int) config('marketrank.log_retention_days', env('LOG_MAX_DAYS', 7));
        $maxSizeMb   = 10;
        $logPath     = storage_path('logs');
        $truncated   = 0;
        $deleted     = 0;

        if (!File::isDirectory($logPath)) {
            return;
        }

        foreach (File::files($logPath) as $file) {
            $ext = $file->getExtension();
            if (!in_array($ext, ['log', 'txt'])) continue;

            $modifiedDaysAgo = now()->diffInDays(\Carbon\Carbon::createFromTimestamp($file->getMTime()));

            // Delete log files older than retention window
            if ($modifiedDaysAgo > $maxDays) {
                if (!$this->dryRun) File::delete($file->getPathname());
                $deleted++;
                continue;
            }

            // Truncate oversized logs (keep last 500 lines, drop rest)
            $sizeMb = $file->getSize() / 1_048_576;
            if ($sizeMb > $maxSizeMb) {
                if (!$this->dryRun) {
                    $lines = file($file->getPathname());
                    $kept  = array_slice($lines, -500);
                    file_put_contents($file->getPathname(), implode('', $kept));
                }
                $truncated++;
            }
        }

        $this->record('log_files_deleted', $deleted);
        $this->record('log_files_truncated', $truncated);
    }

    /*
    |--------------------------------------------------------------------------
    | Reporting
    |--------------------------------------------------------------------------
    */
    private function record(string $key, int $count): void
    {
        $this->report[$key] = $count;
    }

    private function printReport(): void
    {
        $this->newLine();
        $this->table(['Item', 'Count'], collect($this->report)->map(fn ($v, $k) => [$k, $v])->values()->toArray());
    }
}
