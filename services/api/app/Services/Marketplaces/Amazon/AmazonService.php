<?php
namespace App\Services\Marketplaces\Amazon;

use App\Services\Marketplaces\BaseMarketplaceService;

class AmazonService extends BaseMarketplaceService
{
    private AmazonSpApiService $spApi;

    public function __construct()
    {
        $this->spApi = new AmazonSpApiService();
    }

    public function getMarketplace(): string { return 'amazon'; }
    public function getDisplayName(): string { return 'Amazon'; }
    public function requiresOAuth(): bool { return true; }

    /**
     * Fetch a single listing by ASIN via the SP-API Catalog Items endpoint.
     */
    public function fetchListing(string $listingId): array
    {
        if (!$this->spApi->isConfigured()) {
            return ['marketplace' => 'amazon', 'listing_id' => $listingId, 'source' => 'extension'];
        }

        $result = $this->spApi->getItemByAsin($listingId);
        return $result->toArray();
    }

    /**
     * Search Amazon catalog via SP-API.
     */
    public function searchProducts(string $query, array $options = []): array
    {
        if (!$this->spApi->isConfigured()) {
            return ['marketplace' => 'amazon', 'query' => $query, 'results' => []];
        }

        $country = $options['country'] ?? 'US';
        $result = $this->spApi->searchCatalog($query, $country);
        return $result->toArray();
    }

    public function getSellerInfo(string $sellerId): array
    {
        return ['marketplace' => 'amazon', 'seller_id' => $sellerId];
    }

    public function getOAuthUrl(string $redirectUri, array $scopes = []): string
    {
        $clientId = config('services.amazon.client_id');
        return "https://sellercentral.amazon.com/apps/authorize/consent?application_id={$clientId}&redirect_uri={$redirectUri}";
    }

    public function exchangeOAuthCode(string $code, string $redirectUri): array
    {
        return $this->makeRequest('post', 'https://api.amazon.com/auth/o2/token', [
            'grant_type' => 'authorization_code',
            'code' => $code,
            'redirect_uri' => $redirectUri,
            'client_id' => config('services.amazon.client_id'),
            'client_secret' => config('services.amazon.client_secret'),
        ]);
    }

    public function refreshToken(string $refreshToken): array
    {
        return $this->makeRequest('post', 'https://api.amazon.com/auth/o2/token', [
            'grant_type' => 'refresh_token',
            'refresh_token' => $refreshToken,
            'client_id' => config('services.amazon.client_id'),
            'client_secret' => config('services.amazon.client_secret'),
        ]);
    }
}
