<?php

namespace App\Services\Marketplaces\Walmart;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use App\DTOs\ProviderResult;
use App\Enums\ProviderStatus;

/**
 * Walmart Marketplace API v3 Connector
 *
 * Official docs: https://developer.walmart.com/
 * Auth: OAuth 2.0 Client Credentials (no user consent for catalog reads)
 * Base URL: https://marketplace.walmartapis.com
 *
 * Key headers required on every request:
 *  - Authorization: Basic base64(clientId:clientSecret)  (token request)
 *  - Authorization: Bearer {access_token}                (API requests)
 *  - WM_SEC.ACCESS_TOKEN: {access_token}
 *  - WM_QOS.CORRELATION_ID: {uuid}
 *  - WM_SVC.NAME: MarketRank
 *  - WM_CONSUMER.CHANNEL.TYPE: SWAGGER_API_TEST (or production equivalent)
 *  - Accept: application/json
 */
class WalmartApiService
{
    private const BASE_URL   = 'https://marketplace.walmartapis.com';
    private const TOKEN_URL  = 'https://marketplace.walmartapis.com/v3/token';
    private const TOKEN_CACHE_KEY = 'walmart_access_token';
    private const TOKEN_TTL  = 850; // Walmart tokens last 900s; cache for 850 to be safe

    private ?string $clientId;
    private ?string $clientSecret;

    public function __construct()
    {
        $this->clientId     = config('services.walmart.client_id');
        $this->clientSecret = config('services.walmart.client_secret');
    }

    public function isConfigured(): bool
    {
        return !empty($this->clientId) && !empty($this->clientSecret);
    }

    /*
    |--------------------------------------------------------------------------
    | OAuth 2.0 — Client Credentials Grant
    |--------------------------------------------------------------------------
    | Walmart uses Basic auth on the token endpoint.
    | Returns an access token valid for 900 seconds.
    */
    private function getAccessToken(): ?string
    {
        return Cache::remember(self::TOKEN_CACHE_KEY, self::TOKEN_TTL, function () {
            try {
                $response = Http::timeout(15)
                    ->withHeaders([
                        'WM_SVC.NAME'               => 'MarketRank',
                        'WM_QOS.CORRELATION_ID'     => $this->correlationId(),
                        'WM_CONSUMER.CHANNEL.TYPE'  => 'SWAGGER_API_TEST',
                        'Accept'                    => 'application/json',
                    ])
                    ->withBasicAuth($this->clientId, $this->clientSecret)
                    ->asForm()
                    ->post(self::TOKEN_URL, ['grant_type' => 'client_credentials']);

                if ($response->failed()) {
                    Log::error('Walmart token request failed', ['status' => $response->status()]);
                    return null;
                }

                return $response->json('access_token');
            } catch (\Exception $e) {
                Log::error('Walmart token exception', ['message' => $e->getMessage()]);
                return null;
            }
        });
    }

    /*
    |--------------------------------------------------------------------------
    | Item Search (Official: GET /v3/items/walmart/search)
    |--------------------------------------------------------------------------
    */
    public function searchItems(string $query, int $limit = 10): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('walmart', 'Walmart API not configured.');
        }

        $cacheKey = 'walmart_search_' . md5($query) . "_{$limit}";
        if ($cached = Cache::get($cacheKey)) {
            return ProviderResult::cached('walmart', $cached);
        }

        $token = $this->getAccessToken();
        if (!$token) {
            return ProviderResult::fromError('walmart', 'Could not obtain Walmart access token.');
        }

        $response = $this->apiGet('/v3/items/walmart/search', $token, [
            'query' => $query,
            'limit' => min($limit, 25), // Walmart max per request
        ]);

        if (isset($response['error'])) {
            return ProviderResult::fromError('walmart', $response['message'] ?? 'Search failed');
        }

        $ttl = config('marketrank.cache_ttl.search', 3600);
        Cache::put($cacheKey, $response, $ttl);

        return new ProviderResult(
            value: $response,
            provider: 'walmart',
            source: '/v3/items/walmart/search',
            status: ProviderStatus::VERIFIED,
            confidence: 1.0,
            fetchedAt: now(),
            expiresAt: now()->addSeconds($ttl),
            cached: false,
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Get Item by ID (Official: GET /v3/items/{itemId})
    |--------------------------------------------------------------------------
    */
    public function getItem(string $itemId): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('walmart', 'Walmart API not configured.');
        }

        $cacheKey = "walmart_item_{$itemId}";
        if ($cached = Cache::get($cacheKey)) {
            return ProviderResult::cached('walmart', $cached);
        }

        $token = $this->getAccessToken();
        if (!$token) {
            return ProviderResult::fromError('walmart', 'Could not obtain Walmart access token.');
        }

        $response = $this->apiGet("/v3/items/{$itemId}", $token);

        if (isset($response['error'])) {
            return ProviderResult::fromError('walmart', $response['message'] ?? 'Item fetch failed');
        }

        $ttl = config('marketrank.cache_ttl.product', 21600);
        Cache::put($cacheKey, $response, $ttl);

        return new ProviderResult(
            value: $response,
            provider: 'walmart',
            source: "/v3/items/{$itemId}",
            status: ProviderStatus::VERIFIED,
            confidence: 1.0,
            fetchedAt: now(),
            expiresAt: now()->addSeconds($ttl),
            cached: false,
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Authenticated GET with required Walmart headers
    |--------------------------------------------------------------------------
    */
    private function apiGet(string $path, string $token, array $query = []): array
    {
        $maxRetries = 3;
        $attempt    = 0;

        while ($attempt < $maxRetries) {
            $attempt++;
            try {
                $response = Http::timeout(20)
                    ->withHeaders([
                        'Authorization'             => "Bearer {$token}",
                        'WM_SEC.ACCESS_TOKEN'       => $token,
                        'WM_QOS.CORRELATION_ID'     => $this->correlationId(),
                        'WM_SVC.NAME'               => 'MarketRank',
                        'WM_CONSUMER.CHANNEL.TYPE'  => 'SWAGGER_API_TEST',
                        'Accept'                    => 'application/json',
                    ])
                    ->get(self::BASE_URL . $path, $query);

                $status = $response->status();

                if ($status === 429) {
                    if ($attempt < $maxRetries) {
                        usleep(pow(2, $attempt) * 1_000_000);
                        // Refresh token on next attempt
                        Cache::forget(self::TOKEN_CACHE_KEY);
                        $token = $this->getAccessToken() ?? $token;
                        continue;
                    }
                    return ['error' => true, 'message' => 'Walmart rate limit exceeded'];
                }

                if ($status >= 500 && $attempt < $maxRetries) {
                    usleep(1_500_000);
                    continue;
                }

                if ($response->failed()) {
                    return ['error' => true, 'status' => $status, 'message' => 'Walmart API error'];
                }

                return $response->json() ?? [];

            } catch (\Exception $e) {
                if ($attempt < $maxRetries) {
                    usleep(1_000_000);
                    continue;
                }
                Log::error('Walmart API exception', ['message' => $e->getMessage()]);
                return ['error' => true, 'message' => 'Connection error'];
            }
        }

        return ['error' => true, 'message' => 'Max retries exceeded'];
    }

    private function correlationId(): string
    {
        return sprintf('%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
            mt_rand(0, 0xffff), mt_rand(0, 0xffff),
            mt_rand(0, 0xffff),
            mt_rand(0, 0x0fff) | 0x4000,
            mt_rand(0, 0x3fff) | 0x8000,
            mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
        );
    }
}
