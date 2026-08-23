<?php

namespace App\Services\Keywords;

use App\Models\Keyword;
use App\Models\Listing;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * KeywordBrainService
 *
 * Provides NLP-style keyword extraction and normalization for marketplace listings.
 * Designed for cPanel shared hosting — no external NLP library required.
 * Uses rule-based extraction with marketplace-specific stop-word filtering.
 */
class KeywordBrainService
{
    /**
     * Common English stop words that carry no SEO value in marketplace titles.
     */
    private const STOP_WORDS = [
        'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
        'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
        'has', 'have', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
        'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those',
        'it', 'its', 'as', 'up', 'out', 'if', 'about', 'than', 'into', 'through',
        'over', 'after', 'before', 'between', 'each', 'more', 'most', 'other',
        'some', 'such', 'no', 'not', 'only', 'same', 'so', 'then', 'too',
        'very', 's', 't', 'just', 'don', 'now', 'new', 'set', 'pack', 'piece',
        'pcs', 'qty', 'quantity', 'item', 'items', 'buy', 'shop', 'sale', 'free',
    ];

    /**
     * Extract meaningful keywords from a listing's title and description.
     * Returns an array of normalized keyword strings ranked by relevance score.
     *
     * @param  Listing  $listing
     * @return array<array{keyword: string, score: float, source: string}>
     */
    public function extractFromListing(Listing $listing): array
    {
        $keywords = [];

        // Extract from title (higher weight)
        if (!empty($listing->title)) {
            $titleKeywords = $this->extractTokens($listing->title);
            foreach ($titleKeywords as $kw) {
                $score = $this->scoreKeywordRelevance($kw, $listing) + 0.3; // title bonus
                $keywords[$kw] = [
                    'keyword' => $kw,
                    'score'   => min(1.0, $score),
                    'source'  => 'title',
                ];
            }

            // Also extract bigrams from title for compound keyword phrases
            $bigrams = $this->extractBigrams($listing->title);
            foreach ($bigrams as $bigram) {
                if (!isset($keywords[$bigram])) {
                    $keywords[$bigram] = [
                        'keyword' => $bigram,
                        'score'   => 0.7,
                        'source'  => 'title_bigram',
                    ];
                }
            }
        }

        // Extract from description (lower weight)
        if (!empty($listing->description)) {
            $descKeywords = $this->extractTokens($listing->description);
            foreach ($descKeywords as $kw) {
                if (!isset($keywords[$kw])) {
                    $keywords[$kw] = [
                        'keyword' => $kw,
                        'score'   => $this->scoreKeywordRelevance($kw, $listing),
                        'source'  => 'description',
                    ];
                }
            }
        }

        // Sort by score descending
        usort($keywords, fn($a, $b) => $b['score'] <=> $a['score']);

        return array_values(array_slice($keywords, 0, 50));
    }

    /**
     * Normalize a keyword string for consistent storage and dedup.
     * Lowercases, trims, and removes excess punctuation.
     * Result stored in keywords.keyword_normalized column.
     */
    public function normalizeKeyword(string $keyword): string
    {
        $normalized = mb_strtolower(trim($keyword));
        // Remove leading/trailing punctuation
        $normalized = preg_replace('/^[^\w]+|[^\w]+$/', '', $normalized);
        // Collapse internal whitespace
        $normalized = preg_replace('/\s+/', ' ', $normalized);
        return $normalized;
    }

    /**
     * Score a keyword's relevance to a listing (0.0 – 1.0).
     * Higher = more relevant and likely to be a valuable search term.
     */
    public function scoreKeywordRelevance(string $keyword, Listing $listing): float
    {
        $score = 0.4; // base score

        $kw = mb_strtolower($keyword);

        // Boost if keyword appears in the title
        if (!empty($listing->title) && str_contains(mb_strtolower($listing->title), $kw)) {
            $score += 0.3;
        }

        // Boost if keyword appears in brand
        if (!empty($listing->brand) && str_contains(mb_strtolower($listing->brand), $kw)) {
            $score += 0.15;
        }

        // Boost for longer, more specific keywords (long-tail value)
        $wordCount = str_word_count($keyword);
        if ($wordCount >= 3) {
            $score += 0.1;
        } elseif ($wordCount === 2) {
            $score += 0.05;
        }

        // Penalize very short single-char tokens
        if (mb_strlen($keyword) <= 2) {
            $score -= 0.3;
        }

        return round(max(0.0, min(1.0, $score)), 4);
    }

    /**
     * Persist extracted keywords to the database for a listing.
     * Uses firstOrCreate to avoid duplicates. Normalizes before insert.
     *
     * @param  Listing  $listing
     * @param  array    $extractedKeywords  Output of extractFromListing()
     * @return int  Number of new keywords created
     */
    public function persistKeywords(Listing $listing, array $extractedKeywords): int
    {
        $created = 0;

        foreach ($extractedKeywords as $item) {
            try {
                $normalized = $this->normalizeKeyword($item['keyword']);

                if (empty($normalized) || mb_strlen($normalized) < 3) {
                    continue;
                }

                $keyword = Keyword::firstOrCreate(
                    [
                        'user_id'    => $listing->user_id,
                        'keyword'    => $item['keyword'],
                        'marketplace' => $listing->marketplace,
                    ],
                    [
                        'keyword_normalized' => $normalized,
                        'language'           => 'en',
                        'country'            => 'US',
                    ]
                );

                // Link keyword source
                if ($keyword->wasRecentlyCreated) {
                    $created++;
                }

                DB::table('keyword_sources')->insertOrIgnore([
                    'keyword_id'    => $keyword->id,
                    'listing_id'    => $listing->id,
                    'source_type'   => 'listing_' . $item['source'],
                    'source_detail' => null,
                    'created_at'    => now(),
                    'updated_at'    => now(),
                ]);

            } catch (\Exception $e) {
                Log::warning('KeywordBrainService: failed to persist keyword', [
                    'keyword' => $item['keyword'] ?? '',
                    'error'   => $e->getMessage(),
                ]);
            }
        }

        return $created;
    }

    // ──────────────────────────────────────────────────────────────────────
    // Private helpers
    // ──────────────────────────────────────────────────────────────────────

    /**
     * Tokenize a text string into meaningful single-word keywords.
     * Strips stop words, punctuation, and tokens shorter than 3 characters.
     */
    private function extractTokens(string $text): array
    {
        // Strip HTML tags if any crept in from API responses
        $text = strip_tags($text);

        // Normalize whitespace and lowercase
        $text = preg_replace('/\s+/', ' ', mb_strtolower(trim($text)));

        // Split on non-word characters (space, comma, dash, slash, etc.)
        $tokens = preg_split('/[\s,\-\/\|\.\'\"()\[\]{}<>!?;:]+/', $text);

        $filtered = [];
        foreach ($tokens as $token) {
            $token = trim($token, '._-');
            if (
                mb_strlen($token) >= 3
                && !in_array($token, self::STOP_WORDS, true)
                && !is_numeric($token)
                && preg_match('/[a-zA-Z]/', $token) // must contain at least one letter
            ) {
                $filtered[] = $token;
            }
        }

        return array_unique($filtered);
    }

    /**
     * Extract two-word phrases (bigrams) from a title.
     * These are valuable long-tail keyword candidates.
     */
    private function extractBigrams(string $text): array
    {
        $tokens = $this->extractTokens($text);
        $bigrams = [];

        for ($i = 0; $i < count($tokens) - 1; $i++) {
            $bigram = $tokens[$i] . ' ' . $tokens[$i + 1];
            $bigrams[] = $bigram;
        }

        return array_unique($bigrams);
    }
}
