import { storage } from 'wxt/storage';

export interface ApiClientConfig {
  baseUrl: string;
}

export class MarketRankApiClient {
  private baseUrl: string;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl;
  }

  /**
   * Retrieves the stored auth token securely from chrome.storage.local
   */
  private async getToken(): Promise<string | null> {
    // WXT storage wrapper for chrome.storage.local
    return await storage.getItem<string>('local:auth_token');
  }

  /**
   * Sets the auth token after successful login
   */
  public async setToken(token: string): Promise<void> {
    await storage.setItem('local:auth_token', token);
  }

  /**
   * Clears the auth token
   */
  public async clearToken(): Promise<void> {
    await storage.removeItem('local:auth_token');
  }

  /**
   * Makes an authenticated request to the MarketRank PHP backend.
   * ALL secrets (Amazon, eBay, Gemini, etc.) live securely on the backend.
   */
  public async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = await this.getToken();
    
    const headers = new Headers(options.headers || {});
    headers.set('Content-Type', 'application/json');
    headers.set('Accept', 'application/json');
    
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      if (response.status === 401) {
        // Token expired or invalid
        await this.clearToken();
        throw new Error('Unauthorized - Please log in to MarketRank');
      }
      
      let errorMsg = `API Error: ${response.statusText}`;
      try {
        const errorData = await response.json();
        errorMsg = errorData.message || errorData.error || errorMsg;
      } catch (e) {
        // Not JSON
      }
      throw new Error(errorMsg);
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    return await response.json();
  }

  // --- Secure Endpoints proxied through the Laravel Backend ---

  /**
   * Proxy listing analysis to the backend. 
   * The backend uses its securely stored Gemini API key to analyze the listing.
   */
  public async analyzeListing(listingData: any, marketplace: string) {
    return this.request('/api/v1/optimize', {
      method: 'POST',
      body: JSON.stringify({ listing: listingData, marketplace })
    });
  }

  /**
   * Proxy keyword generation to the backend.
   */
  public async generateTitle(listingData: any, marketplace: string, keywords: string[] = []) {
    return this.request('/api/v1/optimize/title', {
      method: 'POST',
      body: JSON.stringify({ listing: listingData, marketplace, keywords })
    });
  }

  /**
   * Send captured competitor data to the backend.
   */
  public async saveCompetitor(listingId: number, marketplace: string, competitorData: any) {
    return this.request('/api/v1/competitors', {
      method: 'POST',
      body: JSON.stringify({
        listing_id: listingId,
        marketplace,
        competitor_name: competitorData.name,
        competitor_url: competitorData.url
      })
    });
  }

  /**
   * Synchronize extracted listing data to the centralized Product Master.
   */
  public async syncListing(listingData: any) {
    return this.request('/api/v1/listings', {
      method: 'POST',
      body: JSON.stringify(listingData)
    });
  }
}

// Singleton instance pointing to the Laravel backend
// In production, this would be an environment variable or determined at build time
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const apiClient = new MarketRankApiClient({
  baseUrl: API_BASE_URL
});
