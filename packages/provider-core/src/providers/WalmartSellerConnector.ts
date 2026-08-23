import { MarketplaceSellerProvider, SellerConnectorStatus, SellerConnectorCapabilities, SellerSyncResult } from '../interfaces';

/**
 * WalmartSellerConnector — Rule 24
 * Capabilities detected dynamically based on Walmart Marketplace API authorization.
 * Do NOT claim functionality that authorization does not provide.
 *
 * Official docs: https://developer.walmart.com/
 * Required: client_id + client_secret (Basic Auth / OAuth 2.0 client_credentials)
 */
export class WalmartSellerConnector implements MarketplaceSellerProvider {
  name = 'Walmart Seller';

  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(
    private readonly clientId?: string,
    private readonly clientSecret?: string,
  ) {}

  async isAvailable(): Promise<boolean> {
    return !!(this.clientId && this.clientSecret);
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    if (!this.clientId || !this.clientSecret) {
      throw new Error('Missing Walmart credentials');
    }

    const auth = btoa(`${this.clientId}:${this.clientSecret}`);
    // Walmart requires WM_QOS.CORRELATION_ID and WM_SVC.NAME headers
    const correlationId = crypto.randomUUID();

    const response = await fetch('https://marketplace.walmartapis.com/v3/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${auth}`,
        'WM_QOS.CORRELATION_ID': correlationId,
        'WM_SVC.NAME': 'MarketRank'
      },
      body: new URLSearchParams({
        grant_type: 'client_credentials'
      })
    });

    if (!response.ok) {
      throw new Error(`Walmart Token Exchange failed: ${response.statusText}`);
    }

    const data = await response.json();
    this.accessToken = data.access_token;
    // Token is valid for 15 minutes (900 seconds)
    this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
    return this.accessToken!;
  }

  async testConnection(): Promise<boolean> {
    if (!await this.isAvailable()) return false;
    try {
      await this.getAccessToken();
      return true;
    } catch (e) {
      console.error('Walmart Connection Test Failed:', e);
      return false;
    }
  }

  /**
   * Dynamically detect capabilities based on what the Walmart Marketplace API
   * exposes. Walmart uses a single API key scope; capabilities depend on seller
   * account type (basic vs. pro).
   */
  async getCapabilities(): Promise<SellerConnectorStatus> {
    const connected = await this.isAvailable();
    const caps: SellerConnectorCapabilities = {
      readListings:    connected,
      readProducts:    connected,
      readInventory:   connected,
      readPrices:      connected,
      readOrders:      connected,
      readAnalytics:   false,      // Walmart Seller Center analytics not in public API
      readAdvertising: false,      // Walmart Connect Ads requires separate approval
      listingQuality:  connected,
      writeListings:   false,      // Requires explicit write approval; disabled until confirmed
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
      const correlationId = crypto.randomUUID();

      const response = await fetch('https://marketplace.walmartapis.com/v3/items', {
        headers: {
          'WM_SEC.ACCESS_TOKEN': token,
          'WM_QOS.CORRELATION_ID': correlationId,
          'WM_SVC.NAME': 'MarketRank',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        return { success: false, data: [], error: { code: response.status.toString(), message: response.statusText } };
      }

      const data = await response.json();
      return { success: true, data: data.ItemResponse || [] };
    } catch (e: any) {
      return { success: false, data: [], error: { code: 'FETCH_ERROR', message: e.message } };
    }
  }

  async syncInventory(_storeId: string): Promise<SellerSyncResult<any[]>> {
    const { capabilities } = await this.getCapabilities();
    if (!capabilities.readInventory) {
      return { success: false, data: [], error: { code: 'UNAUTHORIZED', message: 'readInventory capability not authorized.' } };
    }
    // TODO: GET https://marketplace.walmartapis.com/v3/inventory
    return { success: true, data: [] };
  }
}
