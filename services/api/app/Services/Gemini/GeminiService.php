<?php

namespace App\Services\Gemini;

use App\Contracts\AiServiceInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use App\Models\ProviderUsage;
use App\Exceptions\GeminiQuotaExhaustedException;

class GeminiService implements AiServiceInterface
{
    private string $apiKey;
    private string $model;
    private string $baseUrl = 'https://generativelanguage.googleapis.com/v1beta';

    public function __construct()
    {
        $this->apiKey = config('services.gemini.api_key', '');
        $this->model = config('services.gemini.model', 'gemini-2.5-flash');
    }

    public function isAvailable(): bool
    {
        return !empty($this->apiKey);
    }

    public function optimizeListing(array $listingData, string $marketplace, ?string $byok = null): array
    {
        $prompt = $this->buildOptimizationPrompt($listingData, $marketplace);
        $response = $this->callGemini($prompt, $byok);

        return [
            'recommendations' => $response,
            'marketplace' => $marketplace,
            'model' => $this->model,
            'generated_at' => now()->toIso8601String(),
        ];
    }

    public function generateTitle(array $listingData, string $marketplace, array $keywords = [], ?string $byok = null): string
    {
        $keywordList = implode(', ', $keywords);
        $prompt = <<<PROMPT
You are a marketplace SEO expert for {$marketplace}.

Current product title: {$listingData['title']}
Brand: {$listingData['brand']}
Category: {$listingData['category']}
Target keywords: {$keywordList}

Generate an optimized product title that:
1. Follows {$marketplace} title guidelines and character limits
2. Naturally incorporates the most important target keywords
3. Places the brand name appropriately
4. Is compelling for buyers searching with high purchase intent
5. Does NOT keyword-stuff

Return ONLY the optimized title, no explanation.
PROMPT;

        return $this->callGemini($prompt, $byok ?? null);
    }

    public function generateDescription(array $listingData, string $marketplace, array $keywords = [], ?string $byok = null): string
    {
        $keywordList = implode(', ', $keywords);
        $currentDesc = $listingData['description'] ?? 'No current description';
        $prompt = <<<PROMPT
You are a marketplace SEO expert for {$marketplace}.

Product: {$listingData['title']}
Brand: {$listingData['brand']}
Current description: {$currentDesc}
Target keywords: {$keywordList}

Generate an optimized product description that:
1. Follows {$marketplace} description best practices
2. Naturally incorporates target keywords for search relevance
3. Highlights key product features and benefits
4. Uses clear, scannable formatting
5. Addresses common buyer questions
6. Does NOT make false claims or guarantees

Return ONLY the optimized description.
PROMPT;

        return $this->callGemini($prompt, $byok ?? null);
    }

    public function analyzeCompetitorGap(array $listing, array $competitors, ?string $byok = null): array
    {
        $competitorSummary = '';
        foreach ($competitors as $i => $comp) {
            $num = $i + 1;
            $competitorSummary .= "Competitor {$num}: {$comp['title']} | Price: {$comp['price']} | Rating: {$comp['rating']}\n";
        }

        $prompt = <<<PROMPT
You are a competitive intelligence analyst for ecommerce marketplaces.

Our listing:
Title: {$listing['title']}
Price: {$listing['price']}
Rating: {$listing['rating']}

Competitors:
{$competitorSummary}

Analyze the competitive gap. For each finding, provide:
1. WHAT: The specific competitive difference
2. WHY IT MATTERS: Impact on search ranking or conversion
3. EVIDENCE: Data points supporting this finding
4. ACTION: Specific recommendation for the seller
5. PRIORITY: critical, high, medium, or low
6. CONFIDENCE: percentage (0-100)

Return as JSON array of findings.
PROMPT;

        $response = $this->callGemini($prompt, $byok ?? null);

        try {
            // Try to parse JSON from response
            $cleaned = preg_replace('/```json\s*|\s*```/', '', $response);
            return json_decode($cleaned, true) ?? [];
        } catch (\Exception $e) {
            return [['raw_response' => $response]];
        }
    }

    private function buildOptimizationPrompt(array $data, string $marketplace): string
    {
        $title = $data['title'] ?? 'Unknown';
        $description = $data['description'] ?? 'No description';
        $price = $data['price'] ?? 'Unknown';
        $brand = $data['brand'] ?? 'Unknown';

        return <<<PROMPT
You are a senior ecommerce SEO specialist for {$marketplace}.

Analyze this product listing and provide actionable optimization recommendations.

Title: {$title}
Description: {$description}
Price: {$price}
Brand: {$brand}

For each recommendation, structure your response as:
- ISSUE: What specific problem exists
- WHY IT MATTERS: How this affects search visibility or conversions on {$marketplace}
- EVIDENCE: What data or best practice supports this finding
- RECOMMENDED ACTION: Exactly what the seller should change
- LOCATION: Where in the listing to make the change (title, description, bullet points, etc.)
- PRIORITY: critical, high, medium, or low
- CONFIDENCE: A percentage (0-100) of how confident you are

Important rules:
- Do NOT recommend keyword stuffing
- Do NOT guarantee rankings or sales
- Focus on search relevance, listing completeness, and buyer intent alignment
- Be specific to {$marketplace}'s algorithm and best practices

Provide 5-10 actionable findings.
PROMPT;
    }

    private function callGemini(string $prompt, ?string $byok = null): string
    {
        $activeKey = $byok ?: $this->apiKey;

        if (empty($activeKey)) {
            throw new \RuntimeException('Gemini API key is not configured. Set GEMINI_API_KEY in .env or provide BYOK.');
        }

        $url = "{$this->baseUrl}/models/{$this->model}:generateContent?key={$activeKey}";
        
        // Cache expensive AI generations based on prompt hash (24 hour TTL)
        // Separate cache key by activeKey so BYOK keys don't pollute central cache (and vice versa)
        $cacheKey = 'gemini_prompt_' . md5($prompt . ($byok ? '_byok' : '_central'));
        
        return Cache::remember($cacheKey, now()->addHours(24), function () use ($url, $prompt, $activeKey) {
            $maxRetries = 3;
            $attempt = 0;
            $retryDelayMs = 2000;
            
            // Strip the API key from URL for safe logging
            $safeUrl = preg_replace('/([?&])key=[^&]+/', '$1key=***', $url);

            while ($attempt < $maxRetries) {
                $attempt++;
                try {
                    Log::info("Gemini API Request (Attempt {$attempt}/{$maxRetries})", [
                        'url' => $safeUrl
                    ]);

                    $response = Http::timeout(30)->post($url, [
                        'contents' => [
                            ['parts' => [['text' => $prompt]]]
                        ],
                        'generationConfig' => [
                            'temperature' => 0.7,
                            'maxOutputTokens' => 4096,
                        ],
                    ]);

                    $status = $response->status();

                    if ($status === 429 || $status >= 500) {
                        if ($attempt < $maxRetries) {
                            $sleepMs = $status === 429 ? ($retryDelayMs * pow(2, $attempt)) : $retryDelayMs;
                            usleep($sleepMs * 1000);
                            continue;
                        }
                        Log::error('Gemini API error (Exhausted retries)', ['status' => $status, 'url' => $safeUrl]);
                        
                        if ($status === 429) {
                            throw new GeminiQuotaExhaustedException();
                        }
                        throw new \RuntimeException('Gemini API request failed: ' . $status);
                    }

                    if ($response->failed()) {
                        Log::warning('Gemini API client error', ['status' => $status, 'url' => $safeUrl]);
                        throw new \RuntimeException('Gemini API request failed: ' . $status);
                    }

                    $data = $response->json();
                    
                    if (is_null($data)) {
                        Log::error('Gemini returned invalid JSON', ['url' => $safeUrl]);
                        throw new \RuntimeException('Gemini API returned invalid JSON');
                    }
                    
                    $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';

                    // Track usage
                    $this->trackUsage($data);

                    return $text;

                } catch (\Illuminate\Http\Client\ConnectionException $e) {
                    if ($attempt < $maxRetries) {
                        usleep($retryDelayMs * 1000);
                        continue;
                    }
                    Log::error('Gemini connection error', ['url' => $safeUrl, 'message' => $e->getMessage()]);
                    throw new \RuntimeException('Could not connect to Gemini API');
                }
            }
            throw new \RuntimeException('Max retries exceeded for Gemini API');
        });
    }

    private function trackUsage(array $response): void
    {
        try {
            $tokensUsed = $response['usageMetadata']['totalTokenCount'] ?? 0;
            if (auth()->check()) {
                ProviderUsage::create([
                    'user_id' => auth()->id(),
                    'provider' => 'gemini',
                    'endpoint' => 'generateContent',
                    'tokens_used' => $tokensUsed,
                    'cost' => 0, // Gemini pricing varies
                ]);
            }
        } catch (\Exception $e) {
            Log::warning('Failed to track Gemini usage', ['error' => $e->getMessage()]);
        }
    }
}
