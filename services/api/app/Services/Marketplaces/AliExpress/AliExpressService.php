<?php
namespace App\Services\Marketplaces\AliExpress;

use App\Services\Marketplaces\BaseMarketplaceService;

class AliExpressService extends BaseMarketplaceService
{
    private AliExpressOpenApiService $api;

    public function __construct()
    {
        $this->api = new AliExpressOpenApiService();
    }

    public function getMarketplace(): string { return 'aliexpress'; }
    public function getDisplayName(): string { return 'AliExpress'; }
    public function requiresOAuth(): bool { return false; }

    public function fetchListing(string $listingId): array
    {
        if (!$this->api->isConfigured()) {
            return ['marketplace' => 'aliexpress', 'listing_id' => $listingId];
        }
        $result = $this->api->getProduct($listingId);
        return $result->toArray();
    }

    public function searchProducts(string $query, array $options = []): array
    {
        if (!$this->api->isConfigured()) {
            return ['marketplace' => 'aliexpress', 'query' => $query, 'results' => []];
        }
        $result = $this->api->searchProducts($query, $options['limit'] ?? 10);
        return $result->toArray();
    }

    public function getSellerInfo(string $sellerId): array
    {
        return ['marketplace' => 'aliexpress', 'seller_id' => $sellerId];
    }
}
