<?php

namespace App\Services\Seo;

use App\Models\Listing;
use App\Models\Analysis;
use App\Models\SeoScore;
use App\Models\SeoRecommendation;
use Illuminate\Support\Facades\Log;

/**
 * SeoEngineService
 *
 * Rule-based SEO analysis engine for marketplace listings.
 * Scores each listing dimension (title, description, keywords, images, attributes)
 * and produces actionable recommendations without requiring AI.
 *
 * AI-enhanced optimization is available separately via GeminiService.
 * This engine runs synchronously and is safe for cPanel shared hosting.
 */
class SeoEngineService
{
    /**
     * Marketplace-specific title character limits.
     */
    private const TITLE_LIMITS = [
        'amazon'     => ['min' => 80, 'max' => 200],
        'ebay'       => ['min' => 60, 'max' => 80],
        'walmart'    => ['min' => 50, 'max' => 200],
        'etsy'       => ['min' => 40, 'max' => 140],
        'aliexpress' => ['min' => 60, 'max' => 128],
        'alibaba'    => ['min' => 40, 'max' => 128],
        'default'    => ['min' => 50, 'max' => 200],
    ];

    /**
     * Marketplace-specific description character limits.
     */
    private const DESCRIPTION_LIMITS = [
        'amazon'     => ['min' => 200, 'max' => 2000],
        'ebay'       => ['min' => 200, 'max' => 4000],
        'walmart'    => ['min' => 150, 'max' => 4000],
        'etsy'       => ['min' => 200, 'max' => 13000],
        'aliexpress' => ['min' => 100, 'max' => 5000],
        'alibaba'    => ['min' => 100, 'max' => 5000],
        'default'    => ['min' => 200, 'max' => 4000],
    ];

    // ──────────────────────────────────────────────────────────────────────
    // Public API
    // ──────────────────────────────────────────────────────────────────────

    /**
     * Full SEO analysis of a listing.
     * Persists scores and recommendations to the database.
     *
     * @param  Listing  $listing
     * @param  array    $listingData  Optional override data (from request payload)
     * @return array{scores: array, overall_score: int, findings: array}
     */
    public function analyzeListing(Listing $listing, array $listingData = []): array
    {
        $marketplace = $listing->marketplace;

        // Merge live model data with any override data from the request
        $data = array_merge([
            'title'        => $listing->title,
            'description'  => $listing->description,
            'price'        => $listing->price,
            'brand'        => $listing->brand,
            'images'       => $listing->images ?? [],
            'bullet_points'=> $listing->bullet_points ?? [],
            'attributes'   => $listing->attributes ?? [],
            'rating'       => $listing->rating,
            'review_count' => $listing->review_count,
        ], $listingData);

        // ─── Score each dimension ──────────────────────────────────────────
        $scores = [
            'title'       => $this->scoreTitle($data['title'] ?? '', $marketplace),
            'description' => $this->scoreDescription($data['description'] ?? '', $marketplace),
            'keywords'    => $this->scoreKeywords($data['title'] ?? '', $data['description'] ?? ''),
            'images'      => $this->scoreImages($data['images'] ?? []),
            'attributes'  => $this->scoreAttributes($data['attributes'] ?? [], $data['bullet_points'] ?? []),
        ];

        $overall = (int) round(
            ($scores['title'] * 0.30)
            + ($scores['description'] * 0.25)
            + ($scores['keywords'] * 0.20)
            + ($scores['images'] * 0.15)
            + ($scores['attributes'] * 0.10)
        );

        // ─── Generate actionable findings ─────────────────────────────────
        $findings = $this->generateRecommendations($listing, $data, $scores, $marketplace);

        // ─── Persist scores ────────────────────────────────────────────────
        try {
            SeoScore::updateOrCreate(
                ['listing_id' => $listing->id, 'marketplace' => $marketplace],
                [
                    'title_score'       => $scores['title'],
                    'description_score' => $scores['description'],
                    'keyword_score'     => $scores['keywords'],
                    'image_score'       => $scores['images'],
                    'attribute_score'   => $scores['attributes'],
                    'overall_score'     => $overall,
                ]
            );
        } catch (\Exception $e) {
            Log::warning('SeoEngineService: failed to persist seo_score', ['error' => $e->getMessage()]);
        }

        return [
            'scores'        => $scores,
            'overall_score' => $overall,
            'findings'      => $findings,
            'marketplace'   => $marketplace,
        ];
    }

    /**
     * Score the listing title (0–100).
     */
    public function scoreTitle(string $title, string $marketplace): int
    {
        if (empty(trim($title))) {
            return 0;
        }

        $limits = self::TITLE_LIMITS[$marketplace] ?? self::TITLE_LIMITS['default'];
        $len    = mb_strlen($title);
        $score  = 50; // baseline

        // Length scoring
        if ($len >= $limits['min'] && $len <= $limits['max']) {
            $score += 30;
        } elseif ($len > $limits['max']) {
            $score += 10; // too long — penalize
        } elseif ($len < $limits['min'] && $len >= 20) {
            $score += 15; // short but usable
        }

        // Keyword density — does the title have at least 4 meaningful words?
        $wordCount = str_word_count($title);
        if ($wordCount >= 8) {
            $score += 10;
        } elseif ($wordCount >= 5) {
            $score += 5;
        }

        // Check for ALL CAPS (spam signal)
        if (preg_match('/[A-Z]{5,}/', $title)) {
            $score -= 10;
        }

        // Check for repeated punctuation (spam signal)
        if (preg_match('/[!?]{2,}/', $title)) {
            $score -= 10;
        }

        return max(0, min(100, $score));
    }

    /**
     * Score the listing description (0–100).
     */
    public function scoreDescription(string $description, string $marketplace): int
    {
        if (empty(trim($description))) {
            return 0;
        }

        $limits = self::DESCRIPTION_LIMITS[$marketplace] ?? self::DESCRIPTION_LIMITS['default'];
        $len    = mb_strlen($description);
        $score  = 40; // baseline

        // Length scoring
        if ($len >= $limits['min'] && $len <= $limits['max']) {
            $score += 35;
        } elseif ($len >= ($limits['min'] / 2)) {
            $score += 15;
        }

        // Check for HTML structure (bullet points / paragraphs = good)
        if (preg_match('/<[uo]l>|<li>|<p>|<br\s*\/?>|\n[-*•]/i', $description)) {
            $score += 10;
        }

        // Sentence count — more sentences = more detail
        $sentences = preg_split('/[.!?]+/', $description, -1, PREG_SPLIT_NO_EMPTY);
        if (count($sentences) >= 5) {
            $score += 10;
        } elseif (count($sentences) >= 3) {
            $score += 5;
        }

        // Spam checks
        if (preg_match('/buy now|100% guarantee|best price|click here|limited time/i', $description)) {
            $score -= 10;
        }

        return max(0, min(100, $score));
    }

    // ──────────────────────────────────────────────────────────────────────
    // Private scoring helpers
    // ──────────────────────────────────────────────────────────────────────

    private function scoreKeywords(string $title, string $description): int
    {
        $combined  = $title . ' ' . $description;
        $wordCount = str_word_count(mb_strtolower($combined));
        $score     = 40;

        if ($wordCount >= 100) $score += 30;
        elseif ($wordCount >= 50) $score += 20;
        elseif ($wordCount >= 20) $score += 10;

        // Unique word ratio (keyword diversity)
        $words  = preg_split('/\s+/', mb_strtolower($combined));
        $unique = count(array_unique($words));
        $ratio  = $wordCount > 0 ? $unique / $wordCount : 0;

        if ($ratio >= 0.6) $score += 20;
        elseif ($ratio >= 0.4) $score += 10;
        else $score -= 5; // keyword stuffing

        return max(0, min(100, $score));
    }

    private function scoreImages(array $images): int
    {
        $count = count($images);
        if ($count === 0) return 0;
        if ($count >= 7) return 100;
        if ($count >= 5) return 80;
        if ($count >= 3) return 60;
        if ($count >= 1) return 35;
        return 0;
    }

    private function scoreAttributes(array $attributes, array $bulletPoints): int
    {
        $score = 0;

        $attrCount   = count($attributes);
        $bulletCount = count($bulletPoints);

        // Attributes
        if ($attrCount >= 8) $score += 50;
        elseif ($attrCount >= 5) $score += 35;
        elseif ($attrCount >= 3) $score += 20;
        elseif ($attrCount >= 1) $score += 10;

        // Bullet points
        if ($bulletCount >= 5) $score += 50;
        elseif ($bulletCount >= 3) $score += 35;
        elseif ($bulletCount >= 1) $score += 20;

        return max(0, min(100, $score));
    }

    /**
     * Generate an array of actionable SEO findings/recommendations.
     *
     * @return array<array{priority: string, category: string, issue: string, why_it_matters: string, recommended_action: string, confidence: int}>
     */
    private function generateRecommendations(Listing $listing, array $data, array $scores, string $marketplace): array
    {
        $findings = [];
        $limits   = self::TITLE_LIMITS[$marketplace] ?? self::TITLE_LIMITS['default'];

        // ─── Title findings ────────────────────────────────────────────────
        $title = $data['title'] ?? '';
        $titleLen = mb_strlen($title);

        if (empty(trim($title))) {
            $findings[] = $this->finding('critical', 'title',
                'Missing product title',
                'A title is required for marketplace search indexing.',
                'Add a descriptive title with relevant keywords.',
                100
            );
        } elseif ($titleLen < $limits['min']) {
            $findings[] = $this->finding('high', 'title',
                "Title too short ({$titleLen} chars, minimum {$limits['min']})",
                "Short titles miss keyword opportunities and rank lower on {$marketplace}.",
                "Expand the title to at least {$limits['min']} characters with relevant keywords.",
                90
            );
        } elseif ($titleLen > $limits['max']) {
            $findings[] = $this->finding('medium', 'title',
                "Title too long ({$titleLen} chars, maximum {$limits['max']})",
                "Overly long titles may be truncated by {$marketplace} in search results.",
                "Shorten the title to under {$limits['max']} characters without removing key terms.",
                85
            );
        }

        // ─── Description findings ──────────────────────────────────────────
        $desc = $data['description'] ?? '';
        $descLimits = self::DESCRIPTION_LIMITS[$marketplace] ?? self::DESCRIPTION_LIMITS['default'];

        if (empty(trim($desc))) {
            $findings[] = $this->finding('critical', 'description',
                'Missing product description',
                'Descriptions help buyers make decisions and signal content quality to search algorithms.',
                'Add a detailed description with key features, use cases, and specifications.',
                100
            );
        } elseif (mb_strlen($desc) < $descLimits['min']) {
            $findings[] = $this->finding('high', 'description',
                'Description too short',
                "Thin descriptions rank lower on {$marketplace} and lose buyer confidence.",
                "Expand the description to at least {$descLimits['min']} characters.",
                85
            );
        }

        // ─── Image findings ────────────────────────────────────────────────
        $images = $data['images'] ?? [];
        if (count($images) === 0) {
            $findings[] = $this->finding('critical', 'images',
                'No product images',
                'Listings without images are suppressed on all major marketplaces.',
                'Add at least 1 high-quality product image (minimum 1000×1000px).',
                100
            );
        } elseif (count($images) < 5) {
            $findings[] = $this->finding('medium', 'images',
                'Fewer than 5 images',
                'More images increase buyer confidence and conversion rates.',
                'Add additional images showing different angles, in-use shots, and packaging.',
                75
            );
        }

        // ─── Bullet points findings ────────────────────────────────────────
        $bullets = $data['bullet_points'] ?? [];
        if (count($bullets) < 3) {
            $findings[] = $this->finding('high', 'attributes',
                'Missing or insufficient bullet points',
                'Bullet points are the first scanned content after the title on most marketplaces.',
                'Add 5 concise bullet points highlighting key features and benefits.',
                80
            );
        }

        // ─── Price findings ────────────────────────────────────────────────
        if (empty($data['price'])) {
            $findings[] = $this->finding('high', 'pricing',
                'No price set',
                'Listings without a price are typically hidden from search results.',
                'Set a competitive price for this listing.',
                95
            );
        }

        return $findings;
    }

    /**
     * Build a standardized finding array.
     */
    private function finding(
        string $priority,
        string $category,
        string $issue,
        string $whyItMatters,
        string $recommendedAction,
        int $confidence
    ): array {
        return [
            'priority'           => $priority,
            'category'           => $category,
            'issue'              => $issue,
            'why_it_matters'     => $whyItMatters,
            'recommended_action' => $recommendedAction,
            'confidence'         => $confidence,
            'is_resolved'        => false,
        ];
    }
}
