import { TrendProvider } from '../index';
import { ProviderResponse, ProviderStatus } from '@marketrank/types';

/**
 * GOOGLE TRENDS FALLBACK / SEPARATION RULE (RULE 19):
 * - Treat this provider as OPTIONAL.
 * - At implementation time verify whether official API access is publicly available or requires limited/alpha access.
 * - When legitimate official access exists, support available:
 *   - interest data
 *   - historical trends
 *   - seasonal changes
 *   - geographic differences
 *   - related/rising terms where supported
 * - NEVER convert trend values into fake monthly-search volume.
 * - Trend information and Google Ads search-volume information MUST remain separate.
 */
export class GoogleTrendsProvider implements TrendProvider {
  name = 'Google Trends';
  private apiKey?: string; // Note: Official API might not require an API key, or it might require GCP credentials. Verification required.

  constructor(apiKey?: string) {
    this.apiKey = apiKey;
  }

  async isAvailable(): Promise<boolean> {
    // Treat as OPTIONAL. Needs official API access verification.
    return !!this.apiKey;
  }

  async testConnection(): Promise<boolean> {
    if (!await this.isAvailable()) return false;
    
    // TODO: Verify official API access. If unofficial, do not use.
    return true;
  }

  async getTrendData(keyword: string, _options?: any): Promise<ProviderResponse<any[]>> {
    const now = new Date().toISOString();
    if (!await this.isAvailable()) {
      return {
        value: [],
        provider: 'google-trends',
        source: 'GOOGLE TRENDS',
        status: ProviderStatus.UNAVAILABLE,
        confidence: 0,
        fetchedAt: now,
        cached: false,
        metadata: { reason: 'Google Trends API is unavailable. Ensure official access is configured.' }
      };
    }

    // TODO: Implement using official Google Trends API when available.
    // RULE 19: Never convert trend values into fake monthly-search volume.
    // Trend values (0-100 relative interest) must remain strictly as trend values.
    return {
      value: [
        {
          keyword,
          interestOverTime: [], // e.g. [{ date: '2023-01', interest: 85 }]
          regionalInterest: [],
          relatedQueries: [],
        }
      ],
      provider: 'google-trends',
      source: 'GOOGLE TRENDS',
      status: ProviderStatus.UNAVAILABLE,
      confidence: 0,
      fetchedAt: now,
      cached: false
    };
  }
}
