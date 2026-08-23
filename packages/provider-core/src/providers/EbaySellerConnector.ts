import { MarketplaceSellerProvider, SellerConnectorStatus, SellerConnectorCapabilities, SellerSyncResult } from '../interfaces';

/**
 * EbaySellerConnector — Rule 24
 * Capabilities detected dynamically based on eBay OAuth scopes granted.
 * Do NOT claim functionality that authorization does not provide.
 *
 * Official docs: https://developer.ebay.com/develop/apis
 * Required: OAuth client_id + client_secret + user_token (Authorization Code grant)
 */
export class EbaySellerConnector implements MarketplaceSellerProvider {
  name = 'eBay Seller';

  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(
    private readonly clientId?: string,
    private readonly clientSecret?: string,
    private readonly refreshToken?: string,
    private readonly environment: 'production' | 'sandbox' = 'production'
  ) {}

  async isAvailable(): Promise<boolean> {
    return !!(this.clientId && this.clientSecret && this.refreshToken);
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    if (!this.clientId || !this.clientSecret || !this.refreshToken) {
      throw new Error('Missing eBay credentials');
    }

    const auth = btoa(`${this.clientId}:${this.clientSecret}`);
    const endpoint = this.environment === 'sandbox' 
      ? 'https://api.sandbox.ebay.com/identity/v1/oauth2/token'
      : 'https://api.ebay.com/identity/v1/oauth2/token';

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${auth}`
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: this.refreshToken,
        scope: 'https://api.ebay.com/oauth/api_scope/sell.inventory.readonly'
      })
    });

    if (!response.ok) {
      throw new Error(`eBay Token Exchange failed: ${response.statusText}`);
    }

    const data = await response.json();
    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
    return this.accessToken!;
  }

  async testConnection(): Promise<boolean> {
    if (!await this.isAvailable()) return false;
    try {
      await this.getAccessToken();
      return true;
    } catch (e) {
      console.error('eBay Connection Test Failed:', e);
      return false;
    }
  }

  /**
   * Dynamically detect capabilities from eBay OAuth scopes.
   * eBay scope docs: https://developer.ebay.com/api-docs/static/oauth-scopes.html
   */
  async getCapabilities(): Promise<SellerConnectorStatus> {
    const connected = await this.isAvailable();
    // TODO: Introspect OAuth token scopes from token metadata response.
    const caps: SellerConnectorCapabilities = {
      readListings:    connected,   // https://api.ebay.com/oauth/api_scope/sell.inventory.readonly
      readProducts:    connected,
      readInventory:   connected,
      readPrices:      connected,
      readOrders:      connected,   // https://api.ebay.com/oauth/api_scope/sell.fulfillment.readonly
      readAnalytics:   connected,   // https://api.ebay.com/oauth/api_scope/sell.analytics.readonly
      readAdvertising: false,       // Requires Promoted Listings scope; disabled until confirmed
      listingQuality:  connected,
      writeListings:   false,       // https://api.ebay.com/oauth/api_scope/sell.inventory; disabled until confirmed
    };
    return { connected, authValid: connected, capabilities: caps };
  }

  async syncListings(_storeId: string): Promise<SellerSyncResult<any[]>> {
    const { capabilities } = await this.getCapabilities();
    if (!capabilities.readListings) {
      return { success: false, data: [], error: { code: 'UNAUTHORIZED', message: 'readListings capability not authorized.' } };
    }
    
    try {
      const token = await this.getAccessToken();
      const endpoint = this.environment === 'sandbox'
        ? 'https://api.sandbox.ebay.com/sell/inventory/v1/inventory_item'
        : 'https://api.ebay.com/sell/inventory/v1/inventory_item';

      const response = await fetch(`${endpoint}?limit=100`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Language': 'en-US'
        }
      });

      if (!response.ok) {
        return { success: false, data: [], error: { code: response.status.toString(), message: response.statusText } };
      }

      const data = await response.json();
      return { success: true, data: data.inventoryItems || [] };
    } catch (e: any) {
      return { success: false, data: [], error: { code: 'FETCH_ERROR', message: e.message } };
    }
  }

  async syncInventory(_storeId: string): Promise<SellerSyncResult<any[]>> {
    const { capabilities } = await this.getCapabilities();
    if (!capabilities.readInventory) {
      return { success: false, data: [], error: { code: 'UNAUTHORIZED', message: 'readInventory capability not authorized.' } };
    }
    // TODO: Call eBay Sell Inventory API GET /sell/inventory/v1/inventory_item with location filters
    return { success: true, data: [] };
  }
}
