<?php

namespace App\Services\GoogleAds;

use Google\Ads\GoogleAds\Lib\OAuth2TokenBuilder;
use Google\Ads\GoogleAds\Lib\V16\GoogleAdsClientBuilder;
use Google\Ads\GoogleAds\V16\Services\KeywordPlanIdeaServiceClient;
use Google\Ads\GoogleAds\V16\Services\GenerateKeywordIdeasRequest;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;

class GoogleAdsService
{
    private ?string $developerToken;
    private ?string $clientId;
    private ?string $clientSecret;
    private ?string $refreshToken;
    private ?string $customerId;

    public function __construct()
    {
        $this->developerToken = config('services.google_ads.developer_token');
        $this->clientId = config('services.google_ads.client_id');
        $this->clientSecret = config('services.google_ads.client_secret');
        $this->refreshToken = config('services.google_ads.refresh_token');
        $this->customerId = config('services.google_ads.customer_id');
    }

    public function isConfigured(): bool
    {
        return !empty($this->developerToken) 
            && !empty($this->clientId) 
            && !empty($this->clientSecret) 
            && !empty($this->refreshToken);
    }

    private function getClient()
    {
        if (!$this->isConfigured()) {
            throw new \RuntimeException("Google Ads is not fully configured.");
        }

        $oAuth2Credential = (new OAuth2TokenBuilder())
            ->withClientId($this->clientId)
            ->withClientSecret($this->clientSecret)
            ->withRefreshToken($this->refreshToken)
            ->build();

        // Ensure we use the REST transport. Many cPanel instances lack the gRPC PHP extension.
        // REST is officially supported as a fallback for the Google Ads PHP SDK.
        return (new GoogleAdsClientBuilder())
            ->withOAuth2Credential($oAuth2Credential)
            ->withDeveloperToken($this->developerToken)
            ->withLoginCustomerId($this->customerId)
            ->withTransport('rest')
            ->build();
    }

    /**
     * Get keyword ideas and search volume via Google Keyword Planner.
     * Implements strict caching to avoid quota exhaustion.
     */
    public function getKeywordIdeas(string $keyword): array
    {
        $cacheKey = 'google_ads_keyword_' . md5(strtolower(trim($keyword)));

        return Cache::remember($cacheKey, now()->addDays(7), function () use ($keyword) {
            try {
                $client = $this->getClient();
                $service = $client->getKeywordPlanIdeaServiceClient();
                
                // Formulate the GenerateKeywordIdeas request
                $request = new GenerateKeywordIdeasRequest();
                $request->setCustomerId($this->customerId);
                
                // Map the keyword string to a KeywordSeed
                $keywordSeed = new \Google\Ads\GoogleAds\V16\Services\KeywordSeed();
                $keywordSeed->setKeywords([$keyword]);
                $request->setKeywordSeed($keywordSeed);

                // Execute the request via REST
                $response = $service->generateKeywordIdeas($request);

                $results = [];
                foreach ($response->iterateAllElements() as $idea) {
                    $metrics = $idea->getKeywordIdeaMetrics();
                    $results[] = [
                        'keyword' => $idea->getText(),
                        'search_volume' => $metrics ? $metrics->getAvgMonthlySearches() : null,
                        'competition' => $metrics ? $metrics->getCompetition() : null,
                    ];
                }

                return $results;

            } catch (\Exception $e) {
                Log::error("Google Ads Keyword Planner error", [
                    'keyword' => $keyword, 
                    'message' => $e->getMessage()
                ]);
                throw new \RuntimeException("Failed to fetch Google Ads keyword data.");
            }
        });
    }
}
