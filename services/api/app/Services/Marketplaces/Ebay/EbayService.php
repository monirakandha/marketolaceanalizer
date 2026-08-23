<?php
namespace App\Services\Marketplaces\Ebay;

use App\Services\Marketplaces\BaseMarketplaceService;

class EbayService extends BaseMarketplaceService
{
    private EbayBrowseApiService $browseApi;

    public function __construct()
    {
        $this->browseApi = new EbayBrowseApiService();
    }

    public function getMarketplace(): string { return 'ebay'; }
    public function getDisplayName(): string { return 'eBay'; }
    public function requiresOAuth(): bool { return true; }

    /**
     * Fetch a single listing via eBay Browse API.
     */
    public function fetchListing(string $listingId): array
    {
        if (!$this->browseApi->isConfigured()) {
            return ['marketplace' => 'ebay', 'listing_id' => $listingId, 'source' => 'extension'];
        }

        $result = $this->browseApi->getItem($listingId);
        return $result->toArray();
    }

    /**
     * Search eBay via Browse API.
     */
    public function searchProducts(string $query, array $options = []): array
    {
        if (!$this->browseApi->isConfigured()) {
            return ['marketplace' => 'ebay', 'query' => $query, 'results' => []];
        }

        $country = $options['country'] ?? 'US';
        $limit = $options['limit'] ?? 10;
        $result = $this->browseApi->searchItems($query, $country, $limit);
        return $result->toArray();
    }

    public function getSellerInfo(string $sellerId): array
    {
        return ['marketplace' => 'ebay', 'seller_id' => $sellerId];
    }

    public function getOAuthUrl(string $redirectUri, array $scopes = []): string
    {
        $clientId = config('services.ebay.client_id');
        $scopeStr = implode(' ', $scopes ?: ['https://api.ebay.com/oauth/api_scope']);
        return "https://auth.ebay.com/oauth2/authorize?client_id={$clientId}&redirect_uri={$redirectUri}&response_type=code&scope=" . urlencode($scopeStr);
    }

    public function exchangeOAuthCode(string $code, string $redirectUri): array
    {
        $credentials = base64_encode(config('services.ebay.client_id') . ':' . config('services.ebay.client_secret'));
        return $this->makeRequest('post', 'https://api.ebay.com/identity/v1/oauth2/token', [
            'headers' => ['Authorization' => "Basic {$credentials}", 'Content-Type' => 'application/x-www-form-urlencoded'],
            'form_params' => ['grant_type' => 'authorization_code', 'code' => $code, 'redirect_uri' => $redirectUri],
        ]);
    }

    public function refreshToken(string $refreshToken): array
    {
        $credentials = base64_encode(config('services.ebay.client_id') . ':' . config('services.ebay.client_secret'));
        return $this->makeRequest('post', 'https://api.ebay.com/identity/v1/oauth2/token', [
            'headers' => ['Authorization' => "Basic {$credentials}", 'Content-Type' => 'application/x-www-form-urlencoded'],
            'form_params' => ['grant_type' => 'refresh_token', 'refresh_token' => $refreshToken],
        ]);
    }
}
