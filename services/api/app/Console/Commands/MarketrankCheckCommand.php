<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;
use App\Models\Store;
use App\Models\Listing;
use App\Services\Seo\SeoEngineService;

class MarketrankCheckCommand extends Command
{
    protected $signature = 'marketrank:check 
                            {--marketplace=all : Which marketplace to check (amazon, ebay, etc)}
                            {--listing= : A specific listing ID to check}
                            {--fix : Automatically apply SEO fixes (requires Gemini)}';

    protected $description = 'Perform local SEO and product intelligence checks on listings without external API calls';

    public function handle(SeoEngineService $seoEngine)
    {
        $marketplace = $this->option('marketplace');
        $listingId = $this->option('listing');

        $query = Listing::query();
        
        if ($marketplace !== 'all') {
            $query->where('marketplace', $marketplace);
        }

        if ($listingId) {
            $query->where('id', $listingId);
        }

        $listings = $query->get();

        if ($listings->isEmpty()) {
            $this->info("No listings found matching criteria.");
            return 0;
        }

        $this->info("Running local SEO checks on {$listings->count()} listings...");

        $bar = $this->output->createProgressBar($listings->count());

        foreach ($listings as $listing) {
            $result = $seoEngine->analyzeListing($listing);
            // $result includes 'scores', 'overall_score', 'findings'
            // Persisted directly by SeoEngineService to seo_scores
            
            $bar->advance();
        }

        $bar->finish();
        $this->newLine();
        $this->info("Completed local SEO checks successfully.");

        if ($this->option('fix')) {
            $this->warn("The --fix flag is set, but autonomous fixes are not yet implemented in this CLI. Use the dashboard.");
        }

        return 0;
    }
}
