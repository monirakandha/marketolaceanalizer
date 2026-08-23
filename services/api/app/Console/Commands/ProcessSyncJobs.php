<?php

namespace App\Console\Commands;

use App\Models\SyncJob;
use App\Services\Sync\SyncJobProcessor;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class ProcessSyncJobs extends Command
{
    protected $signature = 'sync:process';
    protected $description = 'Process pending marketplace synchronization jobs';

    public function handle(SyncJobProcessor $processor)
    {
        // Prevent hanging cron jobs
        set_time_limit(55); // A bit under 1 minute since it runs every minute
        $startTime = microtime(true);

        $this->info('Looking for pending sync jobs...');

        // Process jobs until we run out of time
        while (microtime(true) - $startTime < 45) {
            $jobProcessed = false;

            DB::transaction(function () use ($processor, &$jobProcessed) {
                // Find one pending job and lock it
                $job = SyncJob::where('status', 'pending')
                    ->lockForUpdate()
                    ->orderBy('created_at', 'asc')
                    ->first();

                if (!$job) {
                    return;
                }

                $jobProcessed = true;
                $this->info("Processing job ID: {$job->id} (Type: {$job->type})");
                
                $job->update([
                    'status' => 'running',
                    'started_at' => $job->started_at ?? now(),
                ]);

                try {
                    // Process one batch
                    $processor->processBatch($job);
                    $this->info("Job ID {$job->id} batch completed.");

                } catch (\Exception $e) {
                    Log::error("Failed to process sync job {$job->id}", ['error' => $e->getMessage()]);
                    
                    $job->update([
                        'status' => 'failed',
                        'error_message' => $e->getMessage(),
                        'completed_at' => now(),
                    ]);
                    $this->error("Job ID {$job->id} failed.");
                }
            });

            if (!$jobProcessed) {
                // No more pending jobs
                break;
            }
        }
        
        $this->info('Sync process cycle finished.');
    }
}
