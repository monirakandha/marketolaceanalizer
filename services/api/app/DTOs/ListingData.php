<?php

namespace App\DTOs;

/**
 * Data Transfer Object for listing data coming from the browser extension.
 * Validates and normalizes extracted marketplace data before persistence.
 */
class ListingData
{
    public function __construct(
        public readonly string $marketplace,
        public readonly string $title,
        public readonly ?string $description = null,
        public readonly ?float $price = null,
        public readonly string $currency = 'USD',
        public readonly ?string $url = null,
        public readonly ?string $imageUrl = null,
        public readonly ?string $brand = null,
        public readonly ?string $category = null,
        public readonly ?float $rating = null,
        public readonly ?int $reviewCount = null,
        public readonly ?string $availability = null,
        public readonly array $attributes = [],
        public readonly array $bulletPoints = [],
        public readonly array $images = [],
        public readonly string $source = 'extension',
    ) {}

    public static function fromArray(array $data): self
    {
        return new self(
            marketplace: $data['marketplace'] ?? 'unknown',
            title: $data['title'] ?? 'Untitled',
            description: $data['description'] ?? null,
            price: isset($data['price']) ? (float) $data['price'] : null,
            currency: $data['currency'] ?? 'USD',
            url: $data['url'] ?? null,
            imageUrl: $data['image_url'] ?? $data['imageUrl'] ?? null,
            brand: $data['brand'] ?? null,
            category: $data['category'] ?? null,
            rating: isset($data['rating']) ? (float) $data['rating'] : null,
            reviewCount: isset($data['review_count']) ? (int) $data['review_count'] : null,
            availability: $data['availability'] ?? null,
            attributes: $data['attributes'] ?? [],
            bulletPoints: $data['bullet_points'] ?? $data['bulletPoints'] ?? [],
            images: $data['images'] ?? [],
            source: $data['source'] ?? 'extension',
        );
    }

    public function toArray(): array
    {
        return [
            'marketplace' => $this->marketplace,
            'title' => $this->title,
            'description' => $this->description,
            'price' => $this->price,
            'currency' => $this->currency,
            'url' => $this->url,
            'image_url' => $this->imageUrl,
            'brand' => $this->brand,
            'category' => $this->category,
            'rating' => $this->rating,
            'review_count' => $this->reviewCount,
            'availability' => $this->availability,
            'attributes' => $this->attributes,
            'bullet_points' => $this->bulletPoints,
            'images' => $this->images,
        ];
    }
}
