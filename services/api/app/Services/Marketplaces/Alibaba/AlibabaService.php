<?php
namespace App\Services\Marketplaces\Alibaba;

use App\Services\Marketplaces\BaseMarketplaceService;

class AlibabaService extends BaseMarketplaceService
{
    private AlibabaApiService $api;

    public function __construct()
    {
        $this->api = new AlibabaApiService();
    }

    public function getMarketplace(): string { return 'alibaba'; }
    public function getDisplayName(): string { return 'Alibaba'; }
    public function requiresOAuth(): bool { return false; }

    public function fetchListing(string $listingId): array
    {
        if (!$this->api->isConfigured()) {
            return ['marketplace' => 'alibaba', 'listing_id' => $listingId];
        }
        $result = $this->api->getProduct($listingId);
        return $result->toArray();
    }

    public function searchProducts(string $query, array $options = []): array
    {
        if (!$this->api->isConfigured()) {
            return ['marketplace' => 'alibaba', 'query' => $query, 'results' => []];
        }
        $result = $this->api->searchProducts($query, $options['limit'] ?? 10);
        return $result->toArray();
    }

    public function getSellerInfo(string $sellerId): array
    {
        return ['marketplace' => 'alibaba', 'seller_id' => $sellerId];
    }
}
