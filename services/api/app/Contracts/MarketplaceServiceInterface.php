<?php

namespace App\Contracts;

interface MarketplaceServiceInterface
{
    /**
     * Get the marketplace identifier (amazon, ebay, walmart, etc.)
     */
    public function getMarketplace(): string;

    /**
     * Get the human-readable marketplace name
     */
    public function getDisplayName(): string;

    /**
     * Fetch a product listing from the marketplace API
     */
    public function fetchListing(string $listingId): array;

    /**
     * Search for products on the marketplace
     */
    public function searchProducts(string $query, array $options = []): array;

    /**
     * Get seller information
     */
    public function getSellerInfo(string $sellerId): array;

    /**
     * Check if OAuth connection is required
     */
    public function requiresOAuth(): bool;

    /**
     * Get OAuth authorization URL
     */
    public function getOAuthUrl(string $redirectUri, array $scopes = []): string;

    /**
     * Exchange OAuth code for tokens
     */
    public function exchangeOAuthCode(string $code, string $redirectUri): array;

    /**
     * Refresh an expired OAuth token
     */
    public function refreshToken(string $refreshToken): array;
}
