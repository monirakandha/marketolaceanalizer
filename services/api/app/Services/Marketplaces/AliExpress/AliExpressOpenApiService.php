<?php

namespace App\Services\Marketplaces\AliExpress;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use App\DTOs\ProviderResult;
use App\Enums\ProviderStatus;

class AliExpressOpenApiService
{
    /*
    |--------------------------------------------------------------------------
    | AliExpress Open Platform Gateway
    |--------------------------------------------------------------------------
    | Official documented gateway. Do NOT use undocumented endpoints.
    */
    private const GATEWAY = 'https://api-sg.aliexpress.com/sync';

    /*
    |--------------------------------------------------------------------------
    | OAuth Endpoints (Official)
    |--------------------------------------------------------------------------
    */
    private const OAUTH_AUTHORIZE = 'https://api-sg.aliexpress.com/oauth/authorize';
    private const TOKEN_CREATE    = '/auth/token/create';
    private const TOKEN_REFRESH   = '/auth/token/refresh';

    /*
    |--------------------------------------------------------------------------
    | Official API Methods (Documented)
    |--------------------------------------------------------------------------
    */
    private const API_METHODS = [
        'product_get'    => 'aliexpress.ds.product.get',
        'product_search' => 'aliexpress.affiliate.product.query',
        'order_list'     => 'aliexpress.ds.order.list.get',
    ];

    private ?string $appKey;
    private ?string $appSecret;
    private ?string $accessToken;

    public function __construct()
    {
        $this->appKey      = config('services.aliexpress.app_key');
        $this->appSecret   = config('services.aliexpress.app_secret');
        $this->accessToken = config('services.aliexpress.access_token');
    }

    public function isConfigured(): bool
    {
        return !empty($this->appKey) && !empty($this->appSecret);
    }

    public function hasAccessToken(): bool
    {
        return !empty($this->accessToken);
    }

    /*
    |--------------------------------------------------------------------------
    | OAuth Authorization URL
    |--------------------------------------------------------------------------
    */
    public function getOAuthUrl(string $redirectUri): string
    {
        return self::OAUTH_AUTHORIZE . '?' . http_build_query([
            'response_type' => 'code',
            'force_auth'    => 'true',
            'redirect_uri'  => $redirectUri,
            'client_id'     => $this->appKey,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Exchange Authorization Code for Access Token
    |--------------------------------------------------------------------------
    */
    public function exchangeCode(string $code): array
    {
        $params = [
            'app_key'    => $this->appKey,
            'code'       => $code,
            'sign_method' => 'hmac-sha256',
            'timestamp'  => now()->format('Y-m-d H:i:s'),
        ];

        $params['sign'] = $this->generateSignature(self::TOKEN_CREATE, $params);

        try {
            $response = Http::timeout(15)->asForm()->post(self::GATEWAY, array_merge($params, [
                'method' => self::TOKEN_CREATE,
            ]));

            if ($response->failed()) {
                Log::error('AliExpress token exchange failed', ['status' => $response->status()]);
                return ['error' => true, 'message' => 'Token exchange failed'];
            }

            return $response->json() ?? [];

        } catch (\Exception $e) {
            Log::error('AliExpress token exchange error', ['message' => $e->getMessage()]);
            return ['error' => true, 'message' => $e->getMessage()];
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Refresh Access Token
    |--------------------------------------------------------------------------
    */
    public function refreshAccessToken(string $refreshToken): array
    {
        $params = [
            'app_key'       => $this->appKey,
            'refresh_token' => $refreshToken,
            'sign_method'   => 'hmac-sha256',
            'timestamp'     => now()->format('Y-m-d H:i:s'),
        ];

        $params['sign'] = $this->generateSignature(self::TOKEN_REFRESH, $params);

        try {
            $response = Http::timeout(15)->asForm()->post(self::GATEWAY, array_merge($params, [
                'method' => self::TOKEN_REFRESH,
            ]));

            if ($response->failed()) {
                Log::error('AliExpress token refresh failed', ['status' => $response->status()]);
                return ['error' => true, 'message' => 'Token refresh failed'];
            }

            return $response->json() ?? [];

        } catch (\Exception $e) {
            Log::error('AliExpress token refresh error', ['message' => $e->getMessage()]);
            return ['error' => true, 'message' => $e->getMessage()];
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Product Search (Official Affiliate/DS Endpoint)
    |--------------------------------------------------------------------------
    */
    public function searchProducts(string $keyword, int $pageSize = 10): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('aliexpress', 'AliExpress API is not configured.');
        }

        $cacheKey = 'aliexpress_search_' . md5($keyword) . "_{$pageSize}";
        $cached = Cache::get($cacheKey);
        if ($cached) {
            return ProviderResult::cached('aliexpress', $cached);
        }

        $apiMethod = self::API_METHODS['product_search'];
        $params = [
            'app_key'     => $this->appKey,
            'method'      => $apiMethod,
            'sign_method' => 'hmac-sha256',
            'timestamp'   => now()->format('Y-m-d H:i:s'),
            'keywords'    => $keyword,
            'page_size'   => min($pageSize, 50),
        ];

        if ($this->hasAccessToken()) {
            $params['access_token'] = $this->accessToken;
        }

        $params['sign'] = $this->generateSignature($apiMethod, $params);

        $response = $this->makeApiRequest($params);

        if (isset($response['error'])) {
            return ProviderResult::fromError('aliexpress', $response['message'] ?? 'Search failed');
        }

        Cache::put($cacheKey, $response, now()->addHours(4));

        return new ProviderResult(
            value: $response,
            provider: 'aliexpress',
            source: $apiMethod,
            status: ProviderStatus::VERIFIED,
            confidence: 1.0,
            fetchedAt: now(),
            expiresAt: now()->addHours(4),
            cached: false,
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Get Product by ID (Official Endpoint)
    |--------------------------------------------------------------------------
    */
    public function getProduct(string $productId): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('aliexpress', 'AliExpress API is not configured.');
        }

        $cacheKey = "aliexpress_product_{$productId}";
        $cached = Cache::get($cacheKey);
        if ($cached) {
            return ProviderResult::cached('aliexpress', $cached);
        }

        $apiMethod = self::API_METHODS['product_get'];
        $params = [
            'app_key'     => $this->appKey,
            'method'      => $apiMethod,
            'sign_method' => 'hmac-sha256',
            'timestamp'   => now()->format('Y-m-d H:i:s'),
            'product_id'  => $productId,
        ];

        if ($this->hasAccessToken()) {
            $params['access_token'] = $this->accessToken;
        }

        $params['sign'] = $this->generateSignature($apiMethod, $params);

        $response = $this->makeApiRequest($params);

        if (isset($response['error'])) {
            return ProviderResult::fromError('aliexpress', $response['message'] ?? 'Product lookup failed');
        }

        Cache::put($cacheKey, $response, now()->addHours(6));

        return new ProviderResult(
            value: $response,
            provider: 'aliexpress',
            source: $apiMethod,
            status: ProviderStatus::VERIFIED,
            confidence: 1.0,
            fetchedAt: now(),
            expiresAt: now()->addHours(6),
            cached: false,
        );
    }

    /*
    |--------------------------------------------------------------------------
    | HMAC-SHA256 Signature Generation (Official Spec)
    |--------------------------------------------------------------------------
    */
    private function generateSignature(string $apiMethod, array $params): string
    {
        // Remove existing sign if present
        unset($params['sign']);

        // Sort alphabetically by key
        ksort($params);

        // Concatenate key+value pairs
        $signStr = '';
        foreach ($params as $key => $val) {
            $signStr .= $key . $val;
        }

        // Prepend the API method name
        $signStr = $apiMethod . $signStr;

        // HMAC-SHA256 with app secret
        return strtoupper(bin2hex(hash_hmac('sha256', $signStr, $this->appSecret, true)));
    }

    /*
    |--------------------------------------------------------------------------
    | API Request with Retry, 429 Handling, Safe Logging
    |--------------------------------------------------------------------------
    */
    private function makeApiRequest(array $params): array
    {
        $maxRetries = 3;
        $attempt = 0;
        $retryDelayMs = 1500;

        while ($attempt < $maxRetries) {
            $attempt++;

            try {
                Log::info("AliExpress API Request (Attempt {$attempt}/{$maxRetries})", [
                    'method' => $params['method'] ?? 'unknown',
                ]);

                $response = Http::timeout(20)->asForm()->post(self::GATEWAY, $params);
                $status = $response->status();

                if ($status === 429) {
                    if ($attempt < $maxRetries) {
                        $sleepMs = $retryDelayMs * pow(2, $attempt);
                        Log::warning("AliExpress throttled (429). Retrying in {$sleepMs}ms");
                        usleep($sleepMs * 1000);
                        continue;
                    }
                    return ['error' => true, 'message' => 'AliExpress rate limit exceeded'];
                }

                if ($status >= 500) {
                    if ($attempt < $maxRetries) {
                        usleep($retryDelayMs * 1000);
                        continue;
                    }
                    return ['error' => true, 'message' => 'AliExpress server error: ' . $status];
                }

                if ($response->failed()) {
                    return ['error' => true, 'status' => $status, 'message' => 'Client error: ' . $status];
                }

                $json = $response->json();
                if (is_null($json) && !empty($response->body())) {
                    return ['error' => true, 'message' => 'Invalid JSON from AliExpress'];
                }

                return $json ?? [];

            } catch (\Illuminate\Http\Client\ConnectionException $e) {
                if ($attempt < $maxRetries) {
                    usleep($retryDelayMs * 1000);
                    continue;
                }
                Log::error('AliExpress connection failed', ['message' => $e->getMessage()]);
                return ['error' => true, 'message' => 'Connection timeout'];
            } catch (\Exception $e) {
                Log::error('AliExpress unexpected error', ['message' => $e->getMessage()]);
                return ['error' => true, 'message' => 'Unexpected error'];
            }
        }

        return ['error' => true, 'message' => 'Max retries exceeded'];
    }
}
