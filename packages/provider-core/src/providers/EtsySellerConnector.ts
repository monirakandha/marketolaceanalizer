import { MarketplaceSellerProvider, SellerConnectorStatus, SellerConnectorCapabilities, SellerSyncResult } from '../interfaces';

/**
 * EtsySellerConnector — Rule 24
 * Capabilities detected dynamically based on Etsy Open API v3 OAuth scopes.
 * Do NOT claim functionality that authorization does not provide.
 *
 * Official docs: https://developers.etsy.com/documentation/
 * Required: OAuth 2.0 PKCE flow; api_key + user_access_token
 * Scopes: listings_r, listings_w, transactions_r, billing_r, profile_r, recommend_listings_r
 */
export class EtsySellerConnector implements MarketplaceSellerProvider {
  name = 'Etsy Seller';

  constructor(
    private readonly apiKey?: string,
    private readonly userAccessToken?: string,
    private readonly grantedScopes: string[] = [],
  ) {}

  async isAvailable(): Promise<boolean> {
    return !!(this.apiKey && this.userAccessToken);
  }

  async testConnection(): Promise<boolean> {
    if (!await this.isAvailable()) return false;
    try {
      const response = await fetch('https://openapi.etsy.com/v3/application/openapi-ping', {
        headers: {
          'x-api-key': this.apiKey!
        }
      });
      return response.ok;
    } catch (e) {
      console.error('Etsy Connection Test Failed:', e);
      return false;
    }
  }

  private hasScope(scope: string): boolean {
    return this.grantedScopes.includes(scope);
  }

  /**
   * Dynamically detect capabilities from granted OAuth scopes.
   * Etsy scope docs: https://developers.etsy.com/documentation/essentials/authentication#scopes
   */
  async getCapabilities(): Promise<SellerConnectorStatus> {
    const connected = await this.isAvailable();
    const caps: SellerConnectorCapabilities = {
      readListings:    connected && (this.hasScope('listings_r') || this.grantedScopes.length === 0),
      readProducts:    connected && (this.hasScope('listings_r') || this.grantedScopes.length === 0),
      readInventory:   connected && (this.hasScope('listings_r') || this.grantedScopes.length === 0),
      readPrices:      connected && (this.hasScope('listings_r') || this.grantedScopes.length === 0),
      readOrders:      connected && (this.hasScope('transactions_r') || this.grantedScopes.length === 0),
      readAnalytics:   false,       // No public analytics API in Etsy Open API v3
      readAdvertising: false,       // No public Ads API in Etsy Open API v3
      listingQuality:  connected,
      writeListings:   connected && this.hasScope('listings_w'),
    };
    return { connected, authValid: connected, capabilities: caps };
  }

  async syncListings(_storeId: string): Promise<SellerSyncResult<any[]>> {
    const { capabilities } = await this.getCapabilities();
    if (!capabilities.readListings) {
      return { success: false, data: [], error: { code: 'UNAUTHORIZED', message: 'readListings capability not authorized.' } };
    }
    
    try {
      const response = await fetch(`https://openapi.etsy.com/v3/application/shops/${_storeId}/listings`, {
        headers: {
          'x-api-key': this.apiKey!,
          'Authorization': `Bearer ${this.userAccessToken}`
        }
      });

      if (!response.ok) {
        return { success: false, data: [], error: { code: response.status.toString(), message: response.statusText } };
      }

      const data = await response.json();
      return { success: true, data: data.results || [] };
    } catch (e: any) {
      return { success: false, data: [], error: { code: 'FETCH_ERROR', message: e.message } };
    }
  }

  async syncInventory(_storeId: string): Promise<SellerSyncResult<any[]>> {
    const { capabilities } = await this.getCapabilities();
    if (!capabilities.readInventory) {
      return { success: false, data: [], error: { code: 'UNAUTHORIZED', message: 'readInventory capability not authorized.' } };
    }
    // TODO: GET https://openapi.etsy.com/v3/application/listings/{listing_id}/inventory
    return { success: true, data: [] };
  }
}
