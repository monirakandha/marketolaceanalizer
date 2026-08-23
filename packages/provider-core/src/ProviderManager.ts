import { IProvider } from './interfaces';

export class ProviderManager {
  private providers: Map<string, IProvider> = new Map();
  private circuitBreakers: Map<string, { failures: number; nextRetry: number }> = new Map();
  private inProgressRequests: Map<string, Promise<any>> = new Map();
  private requestCache: Map<string, { data: any; expiresAt: number }> = new Map();

  // 1. detectAvailableProviders
  async detectAvailableProviders(): Promise<IProvider[]> {
    const available: IProvider[] = [];
    for (const provider of this.providers.values()) {
      if (await provider.isAvailable()) {
        available.push(provider);
      }
    }
    return available;
  }

  // 2. testConnection
  async testConnection(providerName?: string): Promise<boolean | Record<string, boolean>> {
    if (providerName) {
      const provider = this.providers.get(providerName);
      if (!provider) return false;
      try {
        return await provider.testConnection();
      } catch (e) {
        return false;
      }
    }

    const results: Record<string, boolean> = {};
    for (const [name, provider] of this.providers.entries()) {
      try {
        results[name] = await provider.testConnection();
      } catch (e) {
        results[name] = false;
      }
    }
    return results;
  }

  registerProvider(provider: IProvider) {
    this.providers.set(provider.name, provider);
  }

  getProvider(name: string): IProvider | undefined {
    return this.providers.get(name);
  }

  // 3. routeRequest
  async routeRequest<T>(
    capability: string, // Conceptual, could be refined to specific interface checks
    action: (provider: IProvider) => Promise<T>,
    providerName?: string
  ): Promise<T> {
    const providerToUse = providerName ? this.providers.get(providerName) : Array.from(this.providers.values())[0]; // Simplified routing

    if (!providerToUse) {
      throw new Error(`No provider available for capability: ${capability}`);
    }

    this.checkCircuitBreaker(providerToUse.name);

    try {
      const result = await action(providerToUse);
      this.resetFailure(providerToUse.name);
      return result;
    } catch (error: any) {
      this.handleFailure(providerToUse.name, error);
      throw error;
    }
  }

  // 4. handleQuota
  handleQuota(providerName: string, error: any) {
    if (error?.status === 429 || error?.message?.includes('quota')) {
      const circuit = this.circuitBreakers.get(providerName) || { failures: 0, nextRetry: 0 };
      // Backoff heavily on quota limits (e.g. 15 minutes)
      circuit.nextRetry = Date.now() + 15 * 60 * 1000;
      this.circuitBreakers.set(providerName, circuit);
      console.warn(`[Quota Exceeded] ${providerName} is backed off for 15 minutes.`);
    }
  }

  // 5. handleFailure
  handleFailure(providerName: string, error: any) {
    this.handleQuota(providerName, error);

    const circuit = this.circuitBreakers.get(providerName) || { failures: 0, nextRetry: 0 };
    circuit.failures += 1;
    
    // Exponential backoff
    const backoffMs = Math.min(1000 * Math.pow(2, circuit.failures), 60000);
    circuit.nextRetry = Math.max(circuit.nextRetry, Date.now() + backoffMs);
    
    this.circuitBreakers.set(providerName, circuit);
    console.error(`[Provider Failure] ${providerName} failed. Backing off for ${backoffMs}ms`);
  }

  private resetFailure(providerName: string) {
    this.circuitBreakers.delete(providerName);
  }

  private checkCircuitBreaker(providerName: string) {
    const circuit = this.circuitBreakers.get(providerName);
    if (circuit && Date.now() < circuit.nextRetry) {
      throw new Error(`[Circuit Breaker] ${providerName} is temporarily unavailable.`);
    }
  }

  // 6. cacheResponse
  async cacheResponse<T>(cacheKey: string, ttlMs: number, fetcher: () => Promise<T>): Promise<T> {
    const cached = this.requestCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data as T;
    }

    const data = await fetcher();
    this.requestCache.set(cacheKey, { data, expiresAt: Date.now() + ttlMs });
    return data;
  }

  // 7. deduplicateRequests
  async deduplicateRequests<T>(requestKey: string, fetcher: () => Promise<T>): Promise<T> {
    if (this.inProgressRequests.has(requestKey)) {
      return this.inProgressRequests.get(requestKey) as Promise<T>;
    }

    const promise = fetcher().finally(() => {
      this.inProgressRequests.delete(requestKey);
    });

    this.inProgressRequests.set(requestKey, promise);
    return promise;
  }

  // 8. fallback
  async fallback<T>(primary: () => Promise<T>, secondary: () => Promise<T>): Promise<T> {
    try {
      return await primary();
    } catch (primaryError) {
      console.warn(`[Fallback] Primary provider failed, attempting secondary. Error: ${(primaryError as Error).message}`);
      return await secondary();
    }
  }
}
