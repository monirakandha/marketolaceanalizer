<?php

namespace App\Services\Sync;

use App\Models\SyncJob;
use App\Models\Store;
use App\Models\Listing;
use App\Http\Controllers\Api\V1\MarketplaceController;
use Illuminate\Support\Facades\Log;

/**
 * SyncJobProcessor
 *
 * Processes a single batch of a synchronization job.
 * Designed for cPanel shared hosting: operates on short batches,
 * saves cursor state, and yields execution back so the PHP process
 * does not hit max_execution_time.
 */
class SyncJobProcessor
{
    /**
     * Number of items to process in a single batch (cPanel safe).
     */
    private const BATCH_SIZE = 20;

    /**
     * Process a batch of the given job.
     * Updates the job's meta cursor and status.
     *
     * @param SyncJob $job
     * @return void
     */
    public function processBatch(SyncJob $job): void
    {
        $meta = $job->meta ?? [];
        $type = $job->type;

        if ($type === 'listing_analysis') {
            $this->processListingAnalysis($job);
            return;
        }

        // For store-level syncs
        $store = $job->store;
        if (!$store) {
            $job->update(['status' => 'failed', 'error_message' => 'Store not found']);
            return;
        }

        switch ($type) {
            case 'full_sync':
            case 'listing_sync':
                $this->processListingSync($job, $store, $meta);
                break;
            
            // Other types (keyword_sync, competitor_sync) would go here
            default:
                $job->update(['status' => 'failed', 'error_message' => "Unknown sync type: {$type}"]);
                break;
        }
    }

    private function processListingSync(SyncJob $job, Store $store, array $meta): void
    {
        // Example batch processing logic
        $lastId = $meta['last_processed_id'] ?? 0;
        $processedCount = $meta['processed_count'] ?? 0;
        $totalProcessed = $meta['total_processed'] ?? 0;

        // Fetch a batch of listings to sync
        $listings = Listing::where('store_id', $store->id)
            ->where('id', '>', $lastId)
            ->orderBy('id', 'asc')
            ->limit(self::BATCH_SIZE)
            ->get();

        if ($listings->isEmpty()) {
            // No more listings to process
            $meta['total_processed'] = $totalProcessed + $processedCount;
            $job->meta = $meta;
            $job->status = 'completed';
            $job->completed_at = now();
            $job->save();
            return;
        }

        $highestId = $lastId;
        $batchProcessed = 0;

        foreach ($listings as $listing) {
            try {
                // In a real implementation, we would call the Marketplace API here
                // $marketplaceService = app(MarketplaceController::class)->getService($store->marketplace);
                // $data = $marketplaceService->fetchListing($listing->marketplace_listing_id);
                // $listing->update([...]);
                
                // Simulate work
                usleep(100_000); // 100ms per listing
                $batchProcessed++;
                $highestId = $listing->id;

            } catch (\Exception $e) {
                Log::warning("Sync failed for listing {$listing->id}", ['error' => $e->getMessage()]);
                // We log and continue so one bad listing doesn't break the whole sync
            }
        }

        // Update cursor for the next batch
        $meta['last_processed_id'] = $highestId;
        $meta['processed_count'] = $processedCount + $batchProcessed;
        
        $job->meta = $meta;
        // Keep status as running. Next cron tick will pick it up if there's more work,
        // but wait, the command selects 'pending' jobs. 
        // We should set it to 'pending' so it gets picked up again, OR
        // the command should select 'pending' and 'running' but be careful of overlapping runs.
        // Let's set it to 'pending' to act as a queue.
        $job->status = 'pending'; 
        $job->save();
    }

    private function processListingAnalysis(SyncJob $job): void
    {
        $meta = $job->meta ?? [];
        $listingId = $meta['listing_id'] ?? null;
        
        if (!$listingId) {
            $job->update(['status' => 'failed', 'error_message' => 'No listing_id in meta']);
            return;
        }

        $listing = Listing::find($listingId);
        if (!$listing) {
            $job->update(['status' => 'failed', 'error_message' => 'Listing not found']);
            return;
        }

        try {
            $engine = app(\App\Services\Seo\SeoEngineService::class);
            $listingData = $meta['listing_data'] ?? [];
            
            // Perform analysis
            $engine->analyzeListing($listing, $listingData);

            $job->update([
                'status' => 'completed',
                'completed_at' => now(),
            ]);

        } catch (\Exception $e) {
            Log::error("Analysis job failed", ['error' => $e->getMessage()]);
            $job->update([
                'status' => 'failed',
                'error_message' => $e->getMessage(),
                'completed_at' => now(),
            ]);
        }
    }
}
