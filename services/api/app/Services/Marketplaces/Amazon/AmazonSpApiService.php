<?php

namespace App\Services\Marketplaces\Amazon;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use App\DTOs\ProviderResult;
use App\Enums\ProviderStatus;

class AmazonSpApiService
{
    /*
    |--------------------------------------------------------------------------
    | Amazon SP-API Regional Endpoints
    |--------------------------------------------------------------------------
    */
    private const REGIONS = [
        'na' => [
            'endpoint' => 'https://sellingpartnerapi-na.amazon.com',
            'lwa'      => 'https://api.amazon.com/auth/o2/token',
        ],
        'eu' => [
            'endpoint' => 'https://sellingpartnerapi-eu.amazon.com',
            'lwa'      => 'https://api.amazon.co.uk/auth/o2/token',
        ],
        'fe' => [
            'endpoint' => 'https://sellingpartnerapi-fe.amazon.com',
            'lwa'      => 'https://api.amazon.co.jp/auth/o2/token',
        ],
    ];

    /*
    |--------------------------------------------------------------------------
    | Amazon Marketplace IDs
    |--------------------------------------------------------------------------
    */
    private const MARKETPLACE_IDS = [
        'US' => 'ATVPDKIKX0DER',
        'CA' => 'A2EUQ1WTGCTBG2',
        'MX' => 'A1AM78C64UM0Y8',
        'BR' => 'A2Q3Y263D00KWC',
        'UK' => 'A1F83G8C2ARO7P',
        'DE' => 'A1PA6795UKMFR9',
        'FR' => 'A13V1IB3VIYZZH',
        'IT' => 'APJ6JRA9NG5V4',
        'ES' => 'A1RKKUPIHCS9HS',
        'NL' => 'A1805IZSGTT6HS',
        'JP' => 'A1VC38T7YXB528',
        'AU' => 'A39IBJ37TRP1C6',
        'IN' => 'A21TJRUUN4KGV',
        'AE' => 'A2VIGQ35RCS4UG',
        'SA' => 'A17E79C6D8DWNP',
        'SG' => 'A19VAU5U5O7RUS',
        'PL' => 'A1C3SOZRARQ6R3',
        'SE' => 'A2NODRKZP88ZB9',
    ];

    /*
    |--------------------------------------------------------------------------
    | SP-API Rate Limits (requests per second / burst)
    |--------------------------------------------------------------------------
    */
    private const RATE_LIMITS = [
        'catalog'   => ['rate' => 2, 'burst' => 2],
        'listings'  => ['rate' => 5, 'burst' => 10],
        'orders'    => ['rate' => 0.0167, 'burst' => 20],
        'reports'   => ['rate' => 0.0222, 'burst' => 10],
    ];

    private ?string $clientId;
    private ?string $clientSecret;
    private ?string $refreshToken;
    private string $region;

    public function __construct()
    {
        $this->clientId     = config('services.amazon.client_id');
        $this->clientSecret = config('services.amazon.client_secret');
        $this->refreshToken = config('services.amazon.refresh_token');
        $this->region       = config('services.amazon.region', 'na');
    }

    public function isConfigured(): bool
    {
        return !empty($this->clientId)
            && !empty($this->clientSecret)
            && !empty($this->refreshToken);
    }

    /*
    |--------------------------------------------------------------------------
    | LWA OAuth — Token Exchange
    |--------------------------------------------------------------------------
    | Exchanges a stored refresh_token for a short-lived access_token (1 hour).
    | Cached to avoid redundant token requests.
    */
    public function getAccessToken(): string
    {
        return Cache::remember('amazon_spapi_access_token', now()->addMinutes(50), function () {
            $lwaUrl = self::REGIONS[$this->region]['lwa'] ?? self::REGIONS['na']['lwa'];

            // Strip secrets from log context
            Log::info('Amazon SP-API: Requesting LWA access token', ['region' => $this->region]);

            $response = Http::timeout(15)->asForm()->post($lwaUrl, [
                'grant_type'    => 'refresh_token',
                'refresh_token' => $this->refreshToken,
                'client_id'     => $this->clientId,
                'client_secret' => $this->clientSecret,
            ]);

            if ($response->failed()) {
                Log::error('Amazon SP-API: LWA token exchange failed', [
                    'status' => $response->status(),
                ]);
                throw new \RuntimeException('Amazon LWA token exchange failed: ' . $response->status());
            }

            $data = $response->json();

            if (empty($data['access_token'])) {
                throw new \RuntimeException('Amazon LWA response missing access_token');
            }

            return $data['access_token'];
        });
    }

    /*
    |--------------------------------------------------------------------------
    | Catalog Items API (Read-Only)
    |--------------------------------------------------------------------------
    | Searches the Amazon catalog by keyword or ASIN.
    | Uses the v2022-04-01 Catalog Items API.
    */
    public function searchCatalog(string $keyword, string $country = 'US'): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('amazon', 'Amazon SP-API is not configured.');
        }

        $marketplaceId = self::MARKETPLACE_IDS[$country] ?? self::MARKETPLACE_IDS['US'];
        $cacheKey = "amazon_catalog_{$country}_" . md5($keyword);

        $cached = Cache::get($cacheKey);
        if ($cached) {
            return ProviderResult::cached('amazon', $cached);
        }

        try {
            $token    = $this->getAccessToken();
            $endpoint = self::REGIONS[$this->region]['endpoint'];
            $url      = "{$endpoint}/catalog/2022-04-01/items";

            $response = $this->makeApiRequest('GET', $url, $token, [
                'keywords'       => $keyword,
                'marketplaceIds' => $marketplaceId,
                'includedData'   => 'summaries,images',
                'pageSize'       => 10,
            ]);

            if (isset($response['error'])) {
                return ProviderResult::fromError('amazon', $response['message'] ?? 'Unknown error');
            }

            Cache::put($cacheKey, $response, now()->addHours(6));

            return new ProviderResult(
                value: $response,
                provider: 'amazon',
                source: 'sp-api/catalog/2022-04-01',
                status: ProviderStatus::VERIFIED,
                confidence: 1.0,
                fetchedAt: now(),
                expiresAt: now()->addHours(6),
                cached: false,
            );

        } catch (\Exception $e) {
            Log::error('Amazon SP-API catalog search failed', ['message' => $e->getMessage()]);
            return ProviderResult::fromError('amazon', $e->getMessage());
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Get Item by ASIN (Read-Only)
    |--------------------------------------------------------------------------
    */
    public function getItemByAsin(string $asin, string $country = 'US'): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('amazon', 'Amazon SP-API is not configured.');
        }

        $marketplaceId = self::MARKETPLACE_IDS[$country] ?? self::MARKETPLACE_IDS['US'];
        $cacheKey = "amazon_asin_{$country}_{$asin}";

        $cached = Cache::get($cacheKey);
        if ($cached) {
            return ProviderResult::cached('amazon', $cached);
        }

        try {
            $token    = $this->getAccessToken();
            $endpoint = self::REGIONS[$this->region]['endpoint'];
            $url      = "{$endpoint}/catalog/2022-04-01/items/{$asin}";

            $response = $this->makeApiRequest('GET', $url, $token, [
                'marketplaceIds' => $marketplaceId,
                'includedData'   => 'summaries,images,attributes,dimensions',
            ]);

            if (isset($response['error'])) {
                return ProviderResult::fromError('amazon', $response['message'] ?? 'Unknown error');
            }

            Cache::put($cacheKey, $response, now()->addHours(12));

            return new ProviderResult(
                value: $response,
                provider: 'amazon',
                source: 'sp-api/catalog/2022-04-01',
                status: ProviderStatus::VERIFIED,
                confidence: 1.0,
                fetchedAt: now(),
                expiresAt: now()->addHours(12),
                cached: false,
            );

        } catch (\Exception $e) {
            Log::error('Amazon SP-API ASIN lookup failed', ['asin' => $asin, 'message' => $e->getMessage()]);
            return ProviderResult::fromError('amazon', $e->getMessage());
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Authenticated API Request (with retry, 429 handling, safe logging)
    |--------------------------------------------------------------------------
    */
    private function makeApiRequest(string $method, string $url, string $accessToken, array $params = []): array
    {
        $maxRetries = 3;
        $attempt = 0;
        $retryDelayMs = 1000;

        // Strip any token/key from URL for safe logging
        $safeUrl = preg_replace('/([?&])(key|token|secret)=[^&]+/', '$1$2=***', $url);

        while ($attempt < $maxRetries) {
            $attempt++;

            try {
                Log::info("Amazon SP-API Request (Attempt {$attempt}/{$maxRetries})", [
                    'method' => strtoupper($method),
                    'url'    => $safeUrl,
                ]);

                $pending = Http::timeout(15)
                    ->withHeaders([
                        'x-amz-access-token' => $accessToken,
                        'Content-Type'       => 'application/json',
                    ]);

                $response = strtoupper($method) === 'GET'
                    ? $pending->get($url, $params)
                    : $pending->post($url, $params);

                $status = $response->status();

                // 429 — SP-API Throttling (token bucket exceeded)
                if ($status === 429) {
                    if ($attempt < $maxRetries) {
                        $retryAfter = $response->header('x-amzn-RateLimit-Limit');
                        $sleepMs = $retryDelayMs * pow(2, $attempt);
                        Log::warning("Amazon SP-API throttled (429). Retrying in {$sleepMs}ms", [
                            'rateLimit' => $retryAfter,
                        ]);
                        usleep($sleepMs * 1000);
                        continue;
                    }
                    return ['error' => true, 'message' => 'Amazon rate limit exceeded'];
                }

                // 5xx — Amazon server error
                if ($status >= 500) {
                    if ($attempt < $maxRetries) {
                        usleep($retryDelayMs * 1000);
                        continue;
                    }
                    return ['error' => true, 'message' => 'Amazon server error: ' . $status];
                }

                // 4xx client error (non-retryable)
                if ($response->failed()) {
                    Log::warning('Amazon SP-API client error', ['status' => $status, 'url' => $safeUrl]);
                    return ['error' => true, 'status' => $status, 'message' => 'Client error: ' . $status];
                }

                // JSON Validation
                $json = $response->json();
                if (is_null($json) && !empty($response->body())) {
                    return ['error' => true, 'message' => 'Invalid JSON response from Amazon'];
                }

                return $json ?? [];

            } catch (\Illuminate\Http\Client\ConnectionException $e) {
                if ($attempt < $maxRetries) {
                    usleep($retryDelayMs * 1000);
                    continue;
                }
                Log::error('Amazon SP-API connection failed', ['url' => $safeUrl, 'message' => $e->getMessage()]);
                return ['error' => true, 'message' => 'Connection timeout'];
            } catch (\Exception $e) {
                Log::error('Amazon SP-API unexpected error', ['url' => $safeUrl, 'message' => $e->getMessage()]);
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
        return self::RATE_LIMITS[$api] ?? ['rate' => 1, 'burst' => 5];
    }
}
