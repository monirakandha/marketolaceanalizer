<?php
namespace App\Services\Marketplaces\Walmart;

use App\Services\Marketplaces\BaseMarketplaceService;

class WalmartService extends BaseMarketplaceService
{
    private WalmartApiService $api;

    public function __construct()
    {
        $this->api = new WalmartApiService();
    }

    public function getMarketplace(): string { return 'walmart'; }
    public function getDisplayName(): string { return 'Walmart'; }
    public function requiresOAuth(): bool { return false; }

    public function fetchListing(string $listingId): array
    {
        if (!$this->api->isConfigured()) {
            return ['marketplace' => 'walmart', 'listing_id' => $listingId];
        }

        $result = $this->api->getItem($listingId);
        return $result->toArray();
    }

    public function searchProducts(string $query, array $options = []): array
    {
        if (!$this->api->isConfigured()) {
            return ['marketplace' => 'walmart', 'query' => $query, 'results' => []];
        }
        
        $result = $this->api->searchItems($query);
        return $result->toArray();
    }

    public function getSellerInfo(string $sellerId): array
    {
        return ['marketplace' => 'walmart', 'seller_id' => $sellerId];
    }
}
