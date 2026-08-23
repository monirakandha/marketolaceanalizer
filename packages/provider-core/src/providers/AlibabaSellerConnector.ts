import { MarketplaceSellerProvider, SellerConnectorStatus, SellerConnectorCapabilities, SellerSyncResult } from '../interfaces';

/**
 * AlibabaSellerConnector — Rule 24
 * Capabilities detected dynamically based on Alibaba.com ISMP API authorization.
 * Do NOT claim functionality that authorization does not provide.
 *
 * Official docs: https://developer.alibaba.com/docs
 * Required: app_key + app_secret + access_token (OAuth 2.0)
 * Note: Alibaba.com (B2B) is distinct from AliExpress (B2C/Dropship).
 * Capabilities depend on seller account type (Gold Supplier vs. standard).
 */
export class AlibabaSellerConnector implements MarketplaceSellerProvider {
  name = 'Alibaba.com Seller';

  constructor(
    private readonly appKey?: string,
    private readonly appSecret?: string,
    private readonly accessToken?: string,
  ) {}

  async isAvailable(): Promise<boolean> {
    return !!(this.appKey && this.appSecret && this.accessToken);
  }

  private async generateTopSignature(params: Record<string, string>): Promise<string> {
    if (!this.appSecret) throw new Error('Missing app_secret');
    
    // TOP Protocol signature
    const sortedKeys = Object.keys(params).sort();
    let baseString = this.appSecret;
    for (const key of sortedKeys) {
      baseString += key + params[key];
    }
    baseString += this.appSecret;

    const encoder = new TextEncoder();
    const data = encoder.encode(baseString);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  async testConnection(): Promise<boolean> {
    if (!await this.isAvailable()) return false;
    try {
      const params = {
        method: 'alibaba.seller.authenticate',
        app_key: this.appKey!,
        session: this.accessToken!,
        timestamp: new Date().toISOString().replace('T', ' ').split('.')[0],
        format: 'json',
        v: '2.0',
        sign_method: 'sha256'
      };
      
      const sign = await this.generateTopSignature(params);
      const urlParams = new URLSearchParams({ ...params, sign });

      const response = await fetch(`https://api.taobao.com/router/rest?${urlParams.toString()}`);
      return response.ok;
    } catch (e) {
      console.error('Alibaba Connection Test Failed:', e);
      return false;
    }
  }

  /**
   * Alibaba.com ISMP API capabilities depend on seller tier and granted API
   * permissions. Gold Supplier accounts unlock additional endpoints.
   */
  async getCapabilities(): Promise<SellerConnectorStatus> {
    const connected = await this.isAvailable();
    // TODO: Introspect token scopes from ISMP token response to set accurate caps.
    const caps: SellerConnectorCapabilities = {
      readListings:    connected,
      readProducts:    connected,
      readInventory:   false,      // ISMP inventory APIs require specific approval
      readPrices:      connected,
      readOrders:      connected,
      readAnalytics:   false,      // Alibaba.com analytics not available in public ISMP
      readAdvertising: false,      // P4P (Pay for Performance) ads require separate approval
      listingQuality:  connected,
      writeListings:   false,      // Requires write scope approval; disabled until confirmed
    };
    return { connected, authValid: connected, capabilities: caps };
  }

  async syncListings(_storeId: string): Promise<SellerSyncResult<any[]>> {
    const { capabilities } = await this.getCapabilities();
    if (!capabilities.readListings) {
      return { success: false, data: [], error: { code: 'UNAUTHORIZED', message: 'readListings capability not authorized.' } };
    }
    
    try {
      const params = {
        method: 'alibaba.item.get', // ISMP standard item query
        app_key: this.appKey!,
        session: this.accessToken!,
        timestamp: new Date().toISOString().replace('T', ' ').split('.')[0],
        format: 'json',
        v: '2.0',
        sign_method: 'sha256'
      };

      const sign = await this.generateTopSignature(params);
      const urlParams = new URLSearchParams({ ...params, sign });

      const response = await fetch(`https://api.taobao.com/router/rest?${urlParams.toString()}`);
      if (!response.ok) {
        return { success: false, data: [], error: { code: response.status.toString(), message: response.statusText } };
      }

      const data = await response.json();
      return { success: true, data: data?.alibaba_item_get_response?.result?.items || [] };
    } catch (e: any) {
      return { success: false, data: [], error: { code: 'FETCH_ERROR', message: e.message } };
    }
  }

  async syncInventory(_storeId: string): Promise<SellerSyncResult<any[]>> {
    const { capabilities } = await this.getCapabilities();
    if (!capabilities.readInventory) {
      return { success: false, data: [], error: { code: 'UNAUTHORIZED', message: 'readInventory capability not authorized. Alibaba.com ISMP inventory API requires specific approval.' } };
    }
    // TODO: Call ISMP inventory management APIs when approved
    return { success: true, data: [] };
  }
}
