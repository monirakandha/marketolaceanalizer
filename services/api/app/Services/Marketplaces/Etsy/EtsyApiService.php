<?php

namespace App\Services\Marketplaces\Etsy;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use App\DTOs\ProviderResult;
use App\Enums\ProviderStatus;

/**
 * Etsy Open API v3 Connector
 *
 * Official docs: https://developers.etsy.com/documentation/
 * Auth: OAuth 2.0 Authorization Code (user-scoped) for seller data.
 *       API Key (x-api-key header) for public listing reads.
 *
 * Rate limits: 10 req/second, 10,000 req/day per app (API key tier)
 *
 * Base URL: https://openapi.etsy.com/v3
 *
 * Required scopes for seller access:
 *  listings_r, listings_w, shops_r, transactions_r
 */
class EtsyApiService
{
    private const BASE_URL  = 'https://openapi.etsy.com/v3';
    private const TOKEN_URL = 'https://api.etsy.com/v3/public/oauth/token';

    // Requests per second limit
    private const RATE_LIMIT_PER_SEC = 10;

    private ?string $apiKey;
    private ?string $clientId;
    private ?string $clientSecret;
    private ?string $accessToken;

    public function __construct()
    {
        $this->apiKey      = config('services.etsy.api_key');
        $this->clientId    = config('services.etsy.api_key');  // For Etsy v3, clientId == apiKey
        $this->clientSecret = config('services.etsy.shared_secret');
        $this->accessToken = config('services.etsy.access_token');
    }

    public function isConfigured(): bool
    {
        return !empty($this->apiKey);
    }

    public function hasAccessToken(): bool
    {
        return !empty($this->accessToken);
    }

    /*
    |--------------------------------------------------------------------------
    | OAuth 2.0 — Generate Authorization URL
    |--------------------------------------------------------------------------
    | Etsy v3 uses PKCE. For server-side, we generate a code_verifier and
    | code_challenge. These must be stored temporarily (e.g. session/cache)
    | and used on callback.
    */
    public function getOAuthUrl(string $redirectUri, array $scopes = []): string
    {
        $defaultScopes = ['listings_r', 'shops_r', 'transactions_r'];
        $scopeStr      = implode('%20', $scopes ?: $defaultScopes);

        $codeVerifier  = $this->generateCodeVerifier();
        $codeChallenge = $this->generateCodeChallenge($codeVerifier);

        // Store verifier for use in callback (cache for 10 minutes)
        Cache::put('etsy_pkce_verifier', $codeVerifier, 600);

        $state = bin2hex(random_bytes(16));
        Cache::put('etsy_oauth_state', $state, 600);

        return "https://www.etsy.com/oauth/connect?" . http_build_query([
            'response_type'         => 'code',
            'redirect_uri'          => $redirectUri,
            'scope'                 => implode(' ', $scopes ?: $defaultScopes),
            'client_id'             => $this->clientId,
            'state'                 => $state,
            'code_challenge'        => $codeChallenge,
            'code_challenge_method' => 'S256',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Exchange Authorization Code for Token
    |--------------------------------------------------------------------------
    */
    public function exchangeCode(string $code, string $redirectUri): array
    {
        $codeVerifier = Cache::pull('etsy_pkce_verifier');

        if (!$codeVerifier) {
            return ['error' => true, 'message' => 'PKCE verifier missing or expired.'];
        }

        try {
            $response = Http::timeout(15)->post(self::TOKEN_URL, [
                'grant_type'    => 'authorization_code',
                'client_id'     => $this->clientId,
                'redirect_uri'  => $redirectUri,
                'code'          => $code,
                'code_verifier' => $codeVerifier,
            ]);

            if ($response->failed()) {
                Log::error('Etsy token exchange failed', ['status' => $response->status()]);
                return ['error' => true, 'message' => 'Token exchange failed'];
            }

            return $response->json() ?? [];
        } catch (\Exception $e) {
            Log::error('Etsy token exception', ['message' => $e->getMessage()]);
            return ['error' => true, 'message' => $e->getMessage()];
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Refresh Access Token
    |--------------------------------------------------------------------------
    */
    public function refreshToken(string $refreshToken): array
    {
        try {
            $response = Http::timeout(15)->post(self::TOKEN_URL, [
                'grant_type'    => 'refresh_token',
                'client_id'     => $this->clientId,
                'refresh_token' => $refreshToken,
            ]);

            return $response->json() ?? ['error' => true];
        } catch (\Exception $e) {
            return ['error' => true, 'message' => $e->getMessage()];
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Find Listings by Shop (Official: GET /v3/application/shops/{shopId}/listings/active)
    |--------------------------------------------------------------------------
    */
    public function getShopListings(string $shopId, int $limit = 25): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('etsy', 'Etsy API not configured.');
        }

        $cacheKey = "etsy_shop_{$shopId}_listings_{$limit}";
        if ($cached = Cache::get($cacheKey)) {
            return ProviderResult::cached('etsy', $cached);
        }

        $path     = "/application/shops/{$shopId}/listings/active";
        $response = $this->apiGet($path, ['limit' => min($limit, 100)]);

        if (isset($response['error'])) {
            return ProviderResult::fromError('etsy', $response['message'] ?? 'Shop listings fetch failed');
        }

        $ttl = config('marketrank.cache_ttl.provider', 14400);
        Cache::put($cacheKey, $response, $ttl);

        return new ProviderResult(
            value: $response,
            provider: 'etsy',
            source: $path,
            status: ProviderStatus::VERIFIED,
            confidence: 1.0,
            fetchedAt: now(),
            expiresAt: now()->addSeconds($ttl),
            cached: false,
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Get Listing (Official: GET /v3/application/listings/{listingId})
    |--------------------------------------------------------------------------
    */
    public function getListing(string $listingId): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('etsy', 'Etsy API not configured.');
        }

        $cacheKey = "etsy_listing_{$listingId}";
        if ($cached = Cache::get($cacheKey)) {
            return ProviderResult::cached('etsy', $cached);
        }

        $path     = "/application/listings/{$listingId}";
        $response = $this->apiGet($path);

        if (isset($response['error'])) {
            return ProviderResult::fromError('etsy', $response['message'] ?? 'Listing fetch failed');
        }

        $ttl = config('marketrank.cache_ttl.product', 21600);
        Cache::put($cacheKey, $response, $ttl);

        return new ProviderResult(
            value: $response,
            provider: 'etsy',
            source: $path,
            status: ProviderStatus::VERIFIED,
            confidence: 1.0,
            fetchedAt: now(),
            expiresAt: now()->addSeconds($ttl),
            cached: false,
        );
    }

    /*
    |--------------------------------------------------------------------------
    | API GET with x-api-key header (public) or Bearer token (seller-scoped)
    |--------------------------------------------------------------------------
    */
    private function apiGet(string $path, array $query = []): array
    {
        $maxRetries = 3;
        $attempt    = 0;

        $headers = ['x-api-key' => $this->apiKey, 'Accept' => 'application/json'];
        if ($this->hasAccessToken()) {
            $headers['Authorization'] = "Bearer {$this->accessToken}";
        }

        while ($attempt < $maxRetries) {
            $attempt++;
            try {
                $response = Http::timeout(20)
                    ->withHeaders($headers)
                    ->get(self::BASE_URL . $path, $query);

                $status = $response->status();

                if ($status === 429) {
                    // Etsy rate limit: wait and retry
                    $retryAfter = (int) ($response->header('Retry-After') ?? pow(2, $attempt));
                    if ($attempt < $maxRetries) {
                        Log::warning("Etsy 429 throttle, waiting {$retryAfter}s");
                        sleep($retryAfter);
                        continue;
                    }
                    return ['error' => true, 'message' => 'Etsy rate limit exceeded'];
                }

                if ($status >= 500 && $attempt < $maxRetries) {
                    usleep(1_500_000);
                    continue;
                }

                if ($response->failed()) {
                    return ['error' => true, 'status' => $status, 'message' => 'Etsy API error'];
                }

                return $response->json() ?? [];

            } catch (\Exception $e) {
                if ($attempt < $maxRetries) {
                    usleep(1_000_000);
                    continue;
                }
                Log::error('Etsy API exception', ['message' => $e->getMessage()]);
                return ['error' => true, 'message' => 'Connection error'];
            }
        }

        return ['error' => true, 'message' => 'Max retries exceeded'];
    }

    /*
    |--------------------------------------------------------------------------
    | PKCE Helpers (required for Etsy v3 OAuth)
    |--------------------------------------------------------------------------
    */
    private function generateCodeVerifier(): string
    {
        return rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
    }

    private function generateCodeChallenge(string $verifier): string
    {
        return rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '=');
    }
}
