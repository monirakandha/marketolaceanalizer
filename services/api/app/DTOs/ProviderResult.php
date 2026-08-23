<?php

namespace App\DTOs;

use App\Enums\ProviderStatus;
use Carbon\Carbon;
use Illuminate\Contracts\Support\Arrayable;

class ProviderResult implements Arrayable
{
    public function __construct(
        public readonly mixed $value,
        public readonly string $provider,
        public readonly string $source,
        public readonly ProviderStatus $status,
        public readonly int $confidence = 100,
        public readonly ?Carbon $fetchedAt = null,
        public readonly ?Carbon $expiresAt = null,
        public readonly bool $cached = false,
        public readonly array $metadata = []
    ) {}

    /**
     * Factory method for creating a successful, verified result.
     */
    public static function verified(mixed $value, string $provider, string $source, array $metadata = []): self
    {
        return new self(
            value: $value,
            provider: $provider,
            source: $source,
            status: ProviderStatus::VERIFIED,
            confidence: 100,
            fetchedAt: now(),
            metadata: $metadata
        );
    }

    /**
     * Factory method for creating a failed or unavailable result.
     * Guarantees the application won't crash when a provider fails.
     */
    public static function unavailable(string $provider, string $source, array $metadata = []): self
    {
        return new self(
            value: null,
            provider: $provider,
            source: $source,
            status: ProviderStatus::UNAVAILABLE,
            confidence: 0,
            fetchedAt: now(),
            metadata: $metadata
        );
    }

    /**
     * Factory method for returning a cached result.
     */
    public static function cached(string $provider, mixed $value, array $metadata = []): self
    {
        return new self(
            value: $value,
            provider: $provider,
            source: 'cache',
            status: ProviderStatus::VERIFIED,
            confidence: 100,
            fetchedAt: now(),
            cached: true,
            metadata: $metadata
        );
    }

    /**
     * Factory method for returning an error result.
     * Provider failure must not crash the application.
     */
    public static function fromError(string $provider, string $errorMessage, array $metadata = []): self
    {
        return new self(
            value: null,
            provider: $provider,
            source: 'error',
            status: ProviderStatus::UNAVAILABLE,
            confidence: 0,
            fetchedAt: now(),
            metadata: array_merge(['error' => $errorMessage], $metadata)
        );
    }

    public function toArray(): array
    {
        return [
            'value' => $this->value,
            'provider' => $this->provider,
            'source' => $this->source,
            'status' => $this->status->value,
            'confidence' => $this->confidence,
            'fetchedAt' => $this->fetchedAt?->toIso8601String(),
            'expiresAt' => $this->expiresAt?->toIso8601String(),
            'cached' => $this->cached,
            'metadata' => $this->metadata,
        ];
    }
}
