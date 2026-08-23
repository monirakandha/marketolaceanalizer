import { ProviderResponse, ProviderStatus } from '@marketrank/types';

export interface SearchVolumeData {
  keyword: string;
  volume: number;
  cpc?: number;
  competitionIndex?: number;
  trend?: number[]; // Historical trend data points
}

export interface ISearchVolumeProvider {
  /**
   * Fetch verified search volume data for a specific keyword.
   * Return null if the data is unavailable or rate limited.
   */
  getSearchVolume(keyword: string, country?: string): Promise<ProviderResponse<SearchVolumeData | null>>;
  
  /**
   * Check if the provider is currently available and authenticated.
   */
  testConnection(): Promise<boolean>;
}

export class MockSearchVolumeProvider implements ISearchVolumeProvider {
  async getSearchVolume(keyword: string, country: string = 'US'): Promise<ProviderResponse<SearchVolumeData | null>> {
    // Rule 11 & Rule 19: Do NOT fabricate search volume. 
    // In the mock/free version, we explicitly return UNAVAILABLE for exact volume.
    return {
      value: null,
      provider: 'MockSearchVolumeProvider',
      source: 'MockAPI',
      status: ProviderStatus.UNAVAILABLE,
      confidence: 0,
      fetchedAt: new Date().toISOString(),
      cached: false,
      metadata: {
        reason: 'Free tier does not provide exact search volumes. Connect a verified API in Settings.'
      }
    };
  }

  async testConnection(): Promise<boolean> {
    return true; // Mock is always "connected"
  }
}
