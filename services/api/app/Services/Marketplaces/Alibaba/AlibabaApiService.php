<?php

namespace App\Services\Marketplaces\Alibaba;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use App\DTOs\ProviderResult;
use App\Enums\ProviderStatus;

/**
 * Alibaba Open Platform API Connector
 *
 * Official docs: https://open.alibaba.com/
 * Gateway: https://eco.taobao.com/router/rest  (International)
 *
 * Auth: App Key + HMAC-MD5 signature on every request (same pattern as AliExpress)
 * Seller OAuth: Authorization Code grant for B2B seller data access
 *
 * Key differences from AliExpress:
 *  - Alibaba is B2B (bulk orders, MOQ, trade assurance)
 *  - Product API methods differ (alibaba.product.* namespace)
 *  - No affiliate product search; catalog reads require app approval
 */
class AlibabaApiService
{
    private const GATEWAY    = 'https://eco.taobao.com/router/rest';
    private const AUTH_URL   = 'https://auth.alibaba.com/oauth/authorize';
    private const TOKEN_URL  = 'https://oauth.alibaba.com/token';

    private const API_METHODS = [
        'product_get'    => 'alibaba.icbu.product.get',
        'product_search' => 'alibaba.icbu.product.list',
    ];

    private ?string $appKey;
    private ?string $appSecret;
    private ?string $accessToken;

    public function __construct()
    {
        $this->appKey      = config('services.alibaba.app_key');
        $this->appSecret   = config('services.alibaba.app_secret');
        $this->accessToken = config('services.alibaba.access_token');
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
    | OAuth 2.0 Authorization URL
    |--------------------------------------------------------------------------
    */
    public function getOAuthUrl(string $redirectUri): string
    {
        return self::AUTH_URL . '?' . http_build_query([
            'client_id'     => $this->appKey,
            'redirect_uri'  => $redirectUri,
            'response_type' => 'code',
            'view'          => 'web',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Exchange Code for Access Token
    |--------------------------------------------------------------------------
    */
    public function exchangeCode(string $code, string $redirectUri): array
    {
        try {
            $response = Http::timeout(15)->post(self::TOKEN_URL, [
                'grant_type'    => 'authorization_code',
                'need_refresh_token' => 'true',
                'client_id'     => $this->appKey,
                'client_secret' => $this->appSecret,
                'redirect_uri'  => $redirectUri,
                'code'          => $code,
            ]);

            if ($response->failed()) {
                Log::error('Alibaba token exchange failed', ['status' => $response->status()]);
                return ['error' => true, 'message' => 'Token exchange failed'];
            }

            return $response->json() ?? [];
        } catch (\Exception $e) {
            Log::error('Alibaba token exception', ['message' => $e->getMessage()]);
            return ['error' => true, 'message' => $e->getMessage()];
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Product Search (alibaba.icbu.product.list)
    |--------------------------------------------------------------------------
    */
    public function searchProducts(string $keyword, int $pageSize = 10): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('alibaba', 'Alibaba API not configured.');
        }

        $cacheKey = 'alibaba_search_' . md5($keyword) . "_{$pageSize}";
        if ($cached = Cache::get($cacheKey)) {
            return ProviderResult::cached('alibaba', $cached);
        }

        $apiMethod = self::API_METHODS['product_search'];
        $params    = [
            'app_key'     => $this->appKey,
            'method'      => $apiMethod,
            'timestamp'   => date('Y-m-d H:i:s'),
            'format'      => 'json',
            'v'           => '2.0',
            'sign_method' => 'md5',
            'subject'     => $keyword,
            'page_size'   => min($pageSize, 20),
            'page_no'     => 1,
            'language'    => 'en_US',
        ];

        if ($this->hasAccessToken()) {
            $params['access_token'] = $this->accessToken;
        }

        $params['sign'] = $this->generateSignature($params);
        $response       = $this->makeRequest($params);

        if (isset($response['error'])) {
            return ProviderResult::fromError('alibaba', $response['message'] ?? 'Search failed');
        }

        $ttl = config('marketrank.cache_ttl.search', 3600);
        Cache::put($cacheKey, $response, $ttl);

        return new ProviderResult(
            value: $response,
            provider: 'alibaba',
            source: $apiMethod,
            status: ProviderStatus::VERIFIED,
            confidence: 1.0,
            fetchedAt: now(),
            expiresAt: now()->addSeconds($ttl),
            cached: false,
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Product Get (alibaba.icbu.product.get)
    |--------------------------------------------------------------------------
    */
    public function getProduct(string $productId): ProviderResult
    {
        if (!$this->isConfigured()) {
            return ProviderResult::unavailable('alibaba', 'Alibaba API not configured.');
        }

        $cacheKey = "alibaba_product_{$productId}";
        if ($cached = Cache::get($cacheKey)) {
            return ProviderResult::cached('alibaba', $cached);
        }

        $apiMethod = self::API_METHODS['product_get'];
        $params    = [
            'app_key'     => $this->appKey,
            'method'      => $apiMethod,
            'timestamp'   => date('Y-m-d H:i:s'),
            'format'      => 'json',
            'v'           => '2.0',
            'sign_method' => 'md5',
            'product_id'  => $productId,
            'language'    => 'en_US',
        ];

        if ($this->hasAccessToken()) {
            $params['access_token'] = $this->accessToken;
        }

        $params['sign'] = $this->generateSignature($params);
        $response       = $this->makeRequest($params);

        if (isset($response['error'])) {
            return ProviderResult::fromError('alibaba', $response['message'] ?? 'Product fetch failed');
        }

        $ttl = config('marketrank.cache_ttl.product', 21600);
        Cache::put($cacheKey, $response, $ttl);

        return new ProviderResult(
            value: $response,
            provider: 'alibaba',
            source: $apiMethod,
            status: ProviderStatus::VERIFIED,
            confidence: 1.0,
            fetchedAt: now(),
            expiresAt: now()->addSeconds($ttl),
            cached: false,
        );
    }

    /*
    |--------------------------------------------------------------------------
    | HMAC-MD5 Signature (Alibaba/Taobao Open Platform spec)
    |--------------------------------------------------------------------------
    | 1. Sort params alphabetically
    | 2. Prepend app_secret, append all key+value pairs, append app_secret
    | 3. MD5, uppercase
    */
    private function generateSignature(array $params): string
    {
        unset($params['sign']);
        ksort($params);

        $signStr = $this->appSecret;
        foreach ($params as $key => $val) {
            $signStr .= $key . $val;
        }
        $signStr .= $this->appSecret;

        return strtoupper(md5($signStr));
    }

    /*
    |--------------------------------------------------------------------------
    | HTTP POST to Gateway with retry + 429 handling
    |--------------------------------------------------------------------------
    */
    private function makeRequest(array $params): array
    {
        $maxRetries = 3;
        $attempt    = 0;

        while ($attempt < $maxRetries) {
            $attempt++;
            try {
                $response = Http::timeout(20)->asForm()->post(self::GATEWAY, $params);
                $status   = $response->status();

                if ($status === 429) {
                    if ($attempt < $maxRetries) {
                        Log::warning("Alibaba 429 throttle. Retrying (attempt {$attempt})");
                        usleep(pow(2, $attempt) * 1_000_000);
                        continue;
                    }
                    return ['error' => true, 'message' => 'Alibaba rate limit exceeded'];
                }

                if ($status >= 500 && $attempt < $maxRetries) {
                    usleep(1_500_000);
                    continue;
                }

                if ($response->failed()) {
                    return ['error' => true, 'status' => $status, 'message' => 'Alibaba gateway error'];
                }

                $json = $response->json();
                if (is_null($json)) {
                    return ['error' => true, 'message' => 'Invalid JSON from Alibaba'];
                }

                return $json;

            } catch (\Exception $e) {
                if ($attempt < $maxRetries) {
                    usleep(1_000_000);
                    continue;
                }
                Log::error('Alibaba API error', ['message' => $e->getMessage()]);
                return ['error' => true, 'message' => 'Connection error'];
            }
        }

        return ['error' => true, 'message' => 'Max retries exceeded'];
    }
}
