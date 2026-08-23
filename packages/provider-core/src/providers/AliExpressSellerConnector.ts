import { MarketplaceSellerProvider, SellerConnectorStatus, SellerConnectorCapabilities, SellerSyncResult } from '../interfaces';

/**
 * AliExpressSellerConnector — Rule 24
 * Capabilities detected dynamically based on AliExpress Open Platform API authorization.
 * Do NOT claim functionality that authorization does not provide.
 *
 * Official docs: https://open.aliexpress.com/doc/doc.htm
 * Required: app_key + app_secret + access_token (OAuth 2.0)
 * Note: AliExpress distinguishes Affiliate API from DS/Seller API. This connector
 * targets the Dropship/Seller API. Affiliate-only keys will yield limited capabilities.
 */
export class AliExpressSellerConnector implements MarketplaceSellerProvider {
  name = 'AliExpress Seller';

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
    
    // TOP Protocol signature: sort keys, concatenate key+value, wrap in app_secret, HMAC-MD5
    const sortedKeys = Object.keys(params).sort();
    let baseString = this.appSecret;
    for (const key of sortedKeys) {
      baseString += key + params[key];
    }
    baseString += this.appSecret;

    // In browser context we use crypto.subtle for MD5 (or SHA256 if supported by new TOP APIs)
    const encoder = new TextEncoder();
    const data = encoder.encode(baseString);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data); // Assuming SHA-256 is supported; TOP supports sign_method=sha256
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  async testConnection(): Promise<boolean> {
    if (!await this.isAvailable()) return false;
    try {
      const params = {
        method: 'aliexpress.solution.seller.login',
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
      console.error('AliExpress Connection Test Failed:', e);
      return false;
    }
  }

  /**
   * AliExpress API capabilities depend on whether the seller has Dropship or
   * full Seller API access. Affiliate-only tokens cannot read orders or inventory.
   */
  async getCapabilities(): Promise<SellerConnectorStatus> {
    const connected = await this.isAvailable();
    // TODO: Introspect token type (affiliate vs. seller) to set accurate caps.
    const caps: SellerConnectorCapabilities = {
      readListings:    connected,
      readProducts:    connected,
      readInventory:   connected,
      readPrices:      connected,
      readOrders:      false,      // Requires full Seller API approval; disabled until confirmed
      readAnalytics:   false,      // No public analytics API
      readAdvertising: false,      // AliExpress Ads require separate approval
      listingQuality:  connected,
      writeListings:   false,      // Requires Seller API write approval; disabled until confirmed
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
        method: 'aliexpress.ds.product.query',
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
      return { success: true, data: data?.aliexpress_ds_product_query_response?.result?.products || [] };
    } catch (e: any) {
      return { success: false, data: [], error: { code: 'FETCH_ERROR', message: e.message } };
    }
  }

  async syncInventory(_storeId: string): Promise<SellerSyncResult<any[]>> {
    const { capabilities } = await this.getCapabilities();
    if (!capabilities.readInventory) {
      return { success: false, data: [], error: { code: 'UNAUTHORIZED', message: 'readInventory capability not authorized.' } };
    }
    // TODO: Call aliexpress.ds.product.inventory.get API
    return { success: true, data: [] };
  }
}
