<?php
namespace App\Services\Marketplaces\Etsy;

use App\Services\Marketplaces\BaseMarketplaceService;

class EtsyService extends BaseMarketplaceService
{
    private EtsyApiService $api;

    public function __construct()
    {
        $this->api = new EtsyApiService();
    }

    public function getMarketplace(): string { return 'etsy'; }
    public function getDisplayName(): string { return 'Etsy'; }
    public function requiresOAuth(): bool { return true; }

    public function fetchListing(string $listingId): array
    {
        if (!$this->api->isConfigured()) {
            return ['marketplace' => 'etsy', 'listing_id' => $listingId];
        }
        $result = $this->api->getListing($listingId);
        return $result->toArray();
    }

    public function searchProducts(string $query, array $options = []): array
    {
        if (!$this->api->isConfigured()) {
            return ['marketplace' => 'etsy', 'query' => $query, 'results' => []];
        }
        $result = $this->api->searchListings($query, $options['limit'] ?? 10);
        return $result->toArray();
    }

    public function getSellerInfo(string $sellerId): array
    {
        return ['marketplace' => 'etsy', 'seller_id' => $sellerId];
    }

    public function getOAuthUrl(string $redirectUri, array $scopes = []): string
    {
        $clientId = config('services.etsy.api_key');
        $scopeStr = implode(' ', $scopes ?: ['listings_r']);
        return "https://www.etsy.com/oauth/connect?response_type=code&client_id={$clientId}&redirect_uri={$redirectUri}&scope={$scopeStr}";
    }

    public function exchangeOAuthCode(string $code, string $redirectUri): array
    {
        return [];
    }

    public function refreshToken(string $refreshToken): array
    {
        return [];
    }
}
