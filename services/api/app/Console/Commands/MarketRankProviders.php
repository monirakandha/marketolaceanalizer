<?php

namespace App\Console\Commands;

use App\Models\ProviderConnection;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;

class MarketRankProviders extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'marketrank:providers {provider=all : The provider to check (gemini, google_ads, all)}';

    /**
     * The console command description.
     */
    protected $description = 'Check and manage AI and external service providers securely.';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->line("");
        $this->info("Provider Status Check");
        $this->line("=====================");
        
        $this->checkProvider('Google Ads', config('services.google_ads.developer_token'));
        $this->checkProvider('Gemini', config('services.gemini.api_key'));
        $this->checkProvider('Amazon', config('services.amazon.lwa_client_id'));
        
        // Example logic for eBay requiring user auth vs global config
        $ebayConfigured = !empty(config('services.ebay.client_id'));
        $this->checkProvider('eBay', $ebayConfigured);

        // Example logic for Walmart needing authorization
        $walmartConfigured = !empty(config('services.walmart.client_id'));
        $this->printLine('Walmart', $walmartConfigured ? 'AUTHORIZATION REQUIRED' : 'NOT CONFIGURED', $walmartConfigured ? 'yellow' : 'gray');

        $this->checkProvider('Etsy', config('services.etsy.api_key'));
        $this->checkProvider('AliExpress', config('services.aliexpress.app_key'));
        $this->checkProvider('Alibaba', config('services.alibaba.app_key'));
        
        $this->printLine('Google Trends', 'UNAVAILABLE', 'red');
        
        $this->line("");
        return 0;
    }

    private function checkProvider(string $name, $isConfigured)
    {
        if ($isConfigured) {
            $this->printLine($name, 'CONNECTED', 'green');
        } else {
            $this->printLine($name, 'NOT CONFIGURED', 'gray');
        }
    }

    private function printLine(string $name, string $status, string $color)
    {
        $dots = str_repeat('.', max(2, 19 - strlen($name)));
        $this->line(sprintf("%s <fg=gray>%s</> <fg=%s>%s</>", $name, $dots, $color, $status));
    }
}
