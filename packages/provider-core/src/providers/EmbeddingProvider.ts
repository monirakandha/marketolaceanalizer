import { ProviderResponse, ProviderStatus } from '@marketrank/types';

export interface IEmbeddingProvider {
  /**
   * Generates a vector embedding for the given text.
   */
  embedText(text: string): Promise<ProviderResponse<number[] | null>>;

  /**
   * Generates vector embeddings for a batch of texts.
   */
  embedBatch(texts: string[]): Promise<ProviderResponse<number[][] | null>>;

  /**
   * Check if the provider is currently available and authenticated.
   */
  testConnection(): Promise<boolean>;
}

export class MockEmbeddingProvider implements IEmbeddingProvider {
  async embedText(text: string): Promise<ProviderResponse<number[] | null>> {
    return {
      value: null,
      provider: 'MockEmbeddingProvider',
      source: 'MockAPI',
      status: ProviderStatus.UNAVAILABLE,
      confidence: 0,
      fetchedAt: new Date().toISOString(),
      cached: false,
      metadata: { reason: 'Semantic embeddings require an active AI provider configuration.' }
    };
  }

  async embedBatch(texts: string[]): Promise<ProviderResponse<number[][] | null>> {
    return {
      value: null,
      provider: 'MockEmbeddingProvider',
      source: 'MockAPI',
      status: ProviderStatus.UNAVAILABLE,
      confidence: 0,
      fetchedAt: new Date().toISOString(),
      cached: false,
      metadata: { reason: 'Semantic embeddings require an active AI provider configuration.' }
    };
  }

  async testConnection(): Promise<boolean> {
    return true; // Mock is always connected
  }
}
