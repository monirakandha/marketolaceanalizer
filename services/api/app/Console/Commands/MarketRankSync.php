<?php

namespace App\Console\Commands;

use App\Models\Store;
use App\Models\Listing;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;

class MarketRankSync extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'marketrank {marketplace : The marketplace to sync (amazon, ebay, walmart, etsy, aliexpress, alibaba, all)} 
                            {--batch=50 : The number of items to sync per batch}
                            {--resume : Resume from the last failed or partial sync}';

    /**
     * The console command description.
     */
    protected $description = 'Synchronize marketplace data safely with batching and quota awareness.';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $marketplace = strtolower($this->argument('marketplace'));
        $batchSize = (int) $this->option('batch');
        $resume = $this->option('resume');

        $validMarketplaces = ['amazon', 'ebay', 'walmart', 'etsy', 'aliexpress', 'alibaba'];

        if ($marketplace !== 'all' && !in_array($marketplace, $validMarketplaces)) {
            $this->error("Invalid marketplace. Must be one of: " . implode(', ', $validMarketplaces) . ", or all.");
            return 1;
        }

        $marketplaces = $marketplace === 'all' ? $validMarketplaces : [$marketplace];

        foreach ($marketplaces as $mp) {
            $this->info("Starting sync for marketplace: {$mp}");
            $this->syncMarketplace($mp, $batchSize, $resume);
        }

        $this->info('All sync operations completed.');
        return 0;
    }

    private function syncMarketplace(string $marketplace, int $batchSize, bool $resume)
    {
        // 1. Quota Awareness
        // Ensure we don't exceed API rate limits per marketplace (e.g. 1000 requests per hour)
        $quotaKey = "quota_{$marketplace}";
        if (Cache::has($quotaKey) && Cache::get($quotaKey) >= 1000) {
            $this->warn("Quota exceeded for {$marketplace}. Skipping sync to prevent rate limits.");
            Log::warning("Quota exceeded for {$marketplace} during sync command.");
            return;
        }

        // 2. Fetch target stores for this marketplace
        $query = Store::where('marketplace', $marketplace)->where('is_active', true);
        
        // 3. Resume capability
        if ($resume) {
            $lastProcessedId = Cache::get("sync_last_id_{$marketplace}", 0);
            $query->where('id', '>', $lastProcessedId);
            $this->info("Resuming {$marketplace} from store ID > {$lastProcessedId}");
        } else {
            Cache::forget("sync_last_id_{$marketplace}");
        }

        $stores = $query->orderBy('id')->get();

        if ($stores->isEmpty()) {
            $this->info("No active stores found for {$marketplace}.");
            return;
        }

        foreach ($stores as $store) {
            $this->info("Syncing store ID: {$store->id} ({$store->name})");

            try {
                // 4. Safe Batching
                $this->syncListingsForStore($store, $batchSize);

                // Update resume pointer upon successful store sync
                Cache::put("sync_last_id_{$marketplace}", $store->id, now()->addHours(24));

            } catch (\Exception $e) {
                // 5. Failure Isolation
                // Catch the error, log it securely, and CONTINUE to the next store so one failure doesn't crash the whole command.
                $this->error("Failed to sync store {$store->id}: {$e->getMessage()}");
                Log::error("MarketRank Sync Error", [
                    'marketplace' => $marketplace,
                    'store_id' => $store->id,
                    'error' => $e->getMessage(),
                ]);
                
                continue;
            }
        }
    }

    private function syncListingsForStore(Store $store, int $batchSize)
    {
        // Chunk through listings for safe batching
        Listing::where('store_id', $store->id)->chunk($batchSize, function ($listings) use ($store, $batchSize) {
            $this->line("Processing batch of {$listings->count()} listings for store {$store->id}...");
            
            // In a full implementation, we'd loop through $listings and trigger API calls via the Marketplace Service here.
            
            // Increment the quota tracker
            $quotaKey = "quota_{$store->marketplace}";
            if (!Cache::has($quotaKey)) {
                Cache::put($quotaKey, $listings->count(), now()->addHour()); // Hourly quota bucket
            } else {
                Cache::increment($quotaKey, $listings->count());
            }

            // Simulate API delay for quota safety
            usleep(500000); // 500ms
        });

        $this->line("Store {$store->id} sync completed.");
    }
}
