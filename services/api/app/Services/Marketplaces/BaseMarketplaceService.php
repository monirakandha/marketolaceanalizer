<?php
namespace App\Services\Marketplaces;

use App\Contracts\MarketplaceServiceInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;

abstract class BaseMarketplaceService implements MarketplaceServiceInterface
{
    abstract public function getMarketplace(): string;
    abstract public function getDisplayName(): string;

    public function requiresOAuth(): bool { return false; }
    public function getOAuthUrl(string $redirectUri, array $scopes = []): string { return ''; }
    public function exchangeOAuthCode(string $code, string $redirectUri): array { return []; }
    public function refreshToken(string $refreshToken): array { return []; }

    protected function makeRequest(string $method, string $url, array $options = []): array
    {
        // Don't cache POST requests or requests that exchange/refresh tokens
        if (strtolower($method) !== 'get' || str_contains($url, 'token')) {
            return $this->executeRequest($method, $url, $options);
        }

        $cacheKey = 'marketplace_' . $this->getMarketplace() . '_' . md5($url . serialize($options));
        
        // Cache read requests for 1 hour by default to respect rate limits
        return Cache::remember($cacheKey, now()->addHour(), function () use ($method, $url, $options) {
            return $this->executeRequest($method, $url, $options);
        });
    }

    private function executeRequest(string $method, string $url, array $options = []): array
    {
        $maxRetries = 3;
        $attempt = 0;
        $retryDelayMs = 1000;

        // Strip secrets from URL for safe logging
        $safeUrl = preg_replace('/([?&])(key|token|secret)=[^&]+/', '$1$2=***', $url);
        
        while ($attempt < $maxRetries) {
            $attempt++;
            try {
                Log::info("Marketplace API Request (Attempt {$attempt}/{$maxRetries})", [
                    'method' => strtoupper($method),
                    'url' => $safeUrl,
                    'provider' => $this->getDisplayName()
                ]);

                // Timeout enforced
                $response = Http::timeout(15)->$method($url, $options);
                $status = $response->status();

                // 429 & 5xx Handling / Retry for temporary failures
                if ($status === 429 || $status >= 500) {
                    if ($attempt < $maxRetries) {
                        $sleepMs = $status === 429 ? ($retryDelayMs * pow(2, $attempt)) : $retryDelayMs;
                        usleep($sleepMs * 1000);
                        continue;
                    }
                    Log::error("{$this->getDisplayName()} API error (Exhausted retries)", ['status' => $status, 'url' => $safeUrl]);
                    return ['error' => true, 'status' => $status, 'message' => 'Rate limit or server error'];
                }

                if ($response->failed()) {
                    Log::warning("{$this->getDisplayName()} API client error", ['status' => $status, 'url' => $safeUrl]);
                    return ['error' => true, 'status' => $status, 'message' => 'Client error ' . $status];
                }

                // JSON Validation
                $json = $response->json();
                if (is_null($json) && !empty($response->body())) {
                    Log::error("{$this->getDisplayName()} API returned invalid JSON", ['url' => $safeUrl]);
                    return ['error' => true, 'message' => 'Invalid JSON response'];
                }

                return $json ?? [];

            } catch (\Illuminate\Http\Client\ConnectionException $e) {
                if ($attempt < $maxRetries) {
                    usleep($retryDelayMs * 1000);
                    continue;
                }
                Log::error("{$this->getDisplayName()} connection failed", ['url' => $safeUrl, 'message' => $e->getMessage()]);
                return ['error' => true, 'message' => 'Connection timeout'];
            } catch (\Exception $e) {
                // Error Normalization
                Log::error("{$this->getDisplayName()} request exception", ['url' => $safeUrl, 'message' => $e->getMessage()]);
                return ['error' => true, 'message' => 'Unexpected application error'];
            }
        }
        
        return ['error' => true, 'message' => 'Max retries exceeded'];
    }
}
