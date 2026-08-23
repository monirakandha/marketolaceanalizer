<?php

namespace App\Contracts;

interface AiServiceInterface
{
    /**
     * Generate SEO optimization recommendations for a listing
     */
    public function optimizeListing(array $listingData, string $marketplace): array;

    /**
     * Generate an improved product title
     */
    public function generateTitle(array $listingData, string $marketplace, array $keywords = []): string;

    /**
     * Generate an improved product description
     */
    public function generateDescription(array $listingData, string $marketplace, array $keywords = []): string;

    /**
     * Analyze competitor differences
     */
    public function analyzeCompetitorGap(array $listing, array $competitors): array;

    /**
     * Check if the service is configured and available
     */
    public function isAvailable(): bool;
}
