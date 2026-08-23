<?php

namespace App\Services\Marketplaces\Ebay;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use App\DTOs\ProviderResult;
use App\Enums\ProviderStatus;

class EbayBrowseApiService
{
    /*
    |--------------------------------------------------------------------------
    | eBay API Environments
    |--------------------------------------------------------------------------
    */
    private const ENDPOINTS = [
        'production' => [
            'api'   => 'https://api.ebay.com',
            'auth'  => 'https://api.ebay.com/identity/v1/oauth2/token',
            'oauth' => 'https://auth.ebay.com/oauth2/authorize',
        ],
        'sandbox' => [
            'api'   => 'https://api.sandbox.ebay.com',
            'auth'  => 'https://api.sandbox.ebay.com/identity/v1/oauth2/token',
            'oauth' => 'https://auth.sandbox.ebay.com/oauth2/authorize',
        ],
    ];

    /*
    |--------------------------------------------------------------------------
    | eBay Global Marketplace IDs (X-EBAY-C-MARKETPLACE-ID header)
    |--------------------------------------------------------------------------
    */
    private const MARKETPLACE_IDS = [
        'US' => 'EBAY_US',
        'UK' => 'EBAY_GB',
        'DE' => 'EBAY_DE',
        'AU' => 'EBAY_AU',
        'CA' => 'EBAY_CA',
        'FR' => 'EBAY_FR',
        'IT' => 'EBAY_IT',
        'ES' => 'EBAY_ES',
    ];

    /*
    |--------------------------------------------------------------------------
    | OAuth Scopes
    |--------------------------------------------------------------------------
    | Browse API only requires application (client_credentials) scope.
    | Sell APIs require user-consent scopes.
    */
    private const SCOPES = [
        'browse'    => 'https://api.ebay.com/oauth/api_scope',
        'sell'      => 'https://api.ebay.com/oauth/api_scope/sell.inventory',
        'sell_read' => 'https://api.ebay.com/oauth/api_scope/sell.inventory.readonly',
        'analytics' => 'https://api.ebay.com/oauth/api_scope/sell.analytics.readonly',
    ];

    /*
    |--------------------------------------------------------------------------
    | Rate Limits (per API — default tier)
    |--------------------------------------------------------------------------
    */
    private const RATE_LIMITS = [
        'browse_search'     => ['daily' => 5000, 'per_second' => 5],
        'browse_get_item'   => ['daily' => 5000, 'per_second' => 5],
        'sell_inventory'    => ['daily' => 5000, 'per_second' => 5],
    ];

    private ?string $clientId;
    private ?string $clientSecret;
    private ?string $redirectUri;
    private string $env;

    public function __construct()
    {
        $this->clientId     = config('services.ebay.client_id');
        $this->clientSecret = config('services.ebay.client_secret');
        $this->redirectUri  = config('services.ebay.redirect_uri');
        $this->env          = config('services.ebay.environment', 'production');
    }

    public function isConfigured(): bool
    {
        return !empty($this->clientId) && !empty($this->clientSecret);
    }

    /*
    |--------------------------------------------------------------------------
    | Application Token (Client Credentials Grant)
    |--------------------------------------------------------------------------
    | Used for Browse API — no user consent required.
    | Token valid for ~2 hours; cached for 110 minutes.
    */
    public function getApplicationToken(): string
    {
        return Cache::remember('ebay_app_token', now()->addMinutes(110), function () {
            $authUrl = self::ENDPOINTS[$this->env]['auth'];
            $credentials = base64_encode("{$this->clientId}:{$this->clientSecret}");

            Log::info('eBay: Requesting application access token', ['env' => $this->env]);

            $response = Http::timeout(15)
                ->withHeaders([
                    'Authorization' => "Basic {$credentials}",
                    'Content-Type'  => 'application/x-www-form-urlencoded',
                ])
                ->asForm()
                ->post($authUrl, [
                    'grant_type' => 'client_credentials',
                    'scope'      => self::SCOPES['browse'],
                ]);

            if ($response->failed()) {
                Log::error('eBay application token exchange failed', ['status' => $response->status()]);
                throw new \RuntimeException('eBay application token exchange failed: ' . $response->status());
            }

            $data = $response->json();

            if (empty($data['access_token'])) {
                throw new \RuntimeException('eBay response missing access_token');
            }

            return $data['access_token'];
        });
    }

    /*
    |--------------------------------------------------------------------------
    | Browse API — Search (Read-Only, No User Consent)
    |--------------------------------------------------------------------------
    */
    public function searchItems(string $query, string $country = 'US', int $limit = 10): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('ebay', 'eBay Browse API is not configured.');
        }

        $cacheKey = "ebay_search_{$country}_" . md5($query) . "_{$limit}";
        $cached = Cache::get($cacheKey);
        if ($cached) {
            return ProviderResult::cached('ebay', $cached);
        }

        try {
            $token       = $this->getApplicationToken();
            $apiBase     = self::ENDPOINTS[$this->env]['api'];
            $marketplace = self::MARKETPLACE_IDS[$country] ?? 'EBAY_US';

            $response = $this->makeApiRequest('GET', "{$apiBase}/buy/browse/v1/item_summary/search", $token, [
                'q'     => $query,
                'limit' => $limit,
            ], $marketplace);

            if (isset($response['error'])) {
                return ProviderResult::fromError('ebay', $response['message'] ?? 'Browse search error');
            }

            Cache::put($cacheKey, $response, now()->addHours(4));

            return new ProviderResult(
                value: $response,
                provider: 'ebay',
                source: 'browse/v1/item_summary/search',
                status: ProviderStatus::VERIFIED,
                confidence: 1.0,
                fetchedAt: now(),
                expiresAt: now()->addHours(4),
                cached: false,
            );

        } catch (\Exception $e) {
            Log::error('eBay Browse search failed', ['message' => $e->getMessage()]);
            return ProviderResult::fromError('ebay', $e->getMessage());
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Browse API — Get Item by ID (Read-Only)
    |--------------------------------------------------------------------------
    */
    public function getItem(string $itemId, string $country = 'US'): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('ebay', 'eBay Browse API is not configured.');
        }

        $cacheKey = "ebay_item_{$country}_{$itemId}";
        $cached = Cache::get($cacheKey);
        if ($cached) {
            return ProviderResult::cached('ebay', $cached);
        }

        try {
            $token       = $this->getApplicationToken();
            $apiBase     = self::ENDPOINTS[$this->env]['api'];
            $marketplace = self::MARKETPLACE_IDS[$country] ?? 'EBAY_US';

            $response = $this->makeApiRequest('GET', "{$apiBase}/buy/browse/v1/item/{$itemId}", $token, [], $marketplace);

            if (isset($response['error'])) {
                return ProviderResult::fromError('ebay', $response['message'] ?? 'Item lookup error');
            }

            Cache::put($cacheKey, $response, now()->addHours(6));

            return new ProviderResult(
                value: $response,
                provider: 'ebay',
                source: 'browse/v1/item',
                status: ProviderStatus::VERIFIED,
                confidence: 1.0,
                fetchedAt: now(),
                expiresAt: now()->addHours(6),
                cached: false,
            );

        } catch (\Exception $e) {
            Log::error('eBay item lookup failed', ['itemId' => $itemId, 'message' => $e->getMessage()]);
            return ProviderResult::fromError('ebay', $e->getMessage());
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Authenticated API Request (retry, 429 handling, safe logging)
    |--------------------------------------------------------------------------
    */
    private function makeApiRequest(string $method, string $url, string $accessToken, array $params = [], string $marketplace = 'EBAY_US'): array
    {
        $maxRetries = 3;
        $attempt = 0;
        $retryDelayMs = 1000;

        $safeUrl = preg_replace('/([?&])(key|token|secret)=[^&]+/', '$1$2=***', $url);

        while ($attempt < $maxRetries) {
            $attempt++;

            try {
                Log::info("eBay API Request (Attempt {$attempt}/{$maxRetries})", [
                    'method' => strtoupper($method),
                    'url'    => $safeUrl,
                ]);

                $pending = Http::timeout(15)
                    ->withHeaders([
                        'Authorization'           => "Bearer {$accessToken}",
                        'X-EBAY-C-MARKETPLACE-ID' => $marketplace,
                        'Content-Type'            => 'application/json',
                    ]);

                $response = strtoupper($method) === 'GET'
                    ? $pending->get($url, $params)
                    : $pending->post($url, $params);

                $status = $response->status();

                // 429 — eBay rate limit
                if ($status === 429) {
                    if ($attempt < $maxRetries) {
                        $sleepMs = $retryDelayMs * pow(2, $attempt);
                        Log::warning("eBay throttled (429). Retrying in {$sleepMs}ms");
                        usleep($sleepMs * 1000);
                        continue;
                    }
                    return ['error' => true, 'message' => 'eBay rate limit exceeded'];
                }

                // 5xx — eBay server error
                if ($status >= 500) {
                    if ($attempt < $maxRetries) {
                        usleep($retryDelayMs * 1000);
                        continue;
                    }
                    return ['error' => true, 'message' => 'eBay server error: ' . $status];
                }

                if ($response->failed()) {
                    Log::warning('eBay API client error', ['status' => $status, 'url' => $safeUrl]);
                    return ['error' => true, 'status' => $status, 'message' => 'Client error: ' . $status];
                }

                $json = $response->json();
                if (is_null($json) && !empty($response->body())) {
                    return ['error' => true, 'message' => 'Invalid JSON response from eBay'];
                }

                return $json ?? [];

            } catch (\Illuminate\Http\Client\ConnectionException $e) {
                if ($attempt < $maxRetries) {
                    usleep($retryDelayMs * 1000);
                    continue;
                }
                Log::error('eBay connection failed', ['url' => $safeUrl, 'message' => $e->getMessage()]);
                return ['error' => true, 'message' => 'Connection timeout'];
            } catch (\Exception $e) {
                Log::error('eBay unexpected error', ['url' => $safeUrl, 'message' => $e->getMessage()]);
                return ['error' => true, 'message' => 'Unexpected error'];
            }
        }

        return ['error' => true, 'message' => 'Max retries exceeded'];
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */
    public static function getMarketplaceId(string $country): ?string
    {
        return self::MARKETPLACE_IDS[strtoupper($country)] ?? null;
    }

    public static function getSupportedCountries(): array
    {
        return array_keys(self::MARKETPLACE_IDS);
    }

    public static function getRateLimit(string $api): array
    {
        return self::RATE_LIMITS[$api] ?? ['daily' => 5000, 'per_second' => 5];
    }
}
