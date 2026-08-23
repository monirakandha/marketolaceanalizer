import { BasePageAdapter, PageType, ExtractedPrice, ExtractedShipping, ExtractedVariant } from '@marketrank/marketplace-core';
import { UnifiedListing } from '@marketrank/types';

/**
 * WalmartPageAdapter — Rule 26
 * Focused exclusively on Walmart pages. Never scrape other marketplaces here.
 * Rule 25: READ-FIRST. No write operations. All data returned is for display only.
 */
export class WalmartPageAdapter extends BasePageAdapter {
  getMarketplaceName(): string {
    return 'Walmart';
  }

  detectMarketplace(url: string): boolean {
    return /walmart\.com/.test(url);
  }

  detectPageType(url: string): PageType {
    if (/\/ip\//.test(url)) return 'PRODUCT';
    if (/\/search/.test(url) || /\/browse/.test(url)) return 'SEARCH_RESULTS';
    if (/\/cp\//.test(url)) return 'CATEGORY';
    if (/\/seller\//.test(url)) return 'SELLER_STORE';
    return 'UNKNOWN';
  }

  extractListing(document: Document): Partial<UnifiedListing> {
    const rawData: any = {
      marketplace: 'Walmart',
      url: document.location.href,
      title: document.title,
    };

    // 1. Structured data first (source: STRUCTURED_DATA)
    const ld = this.extractJsonLd(document);
    if (ld) {
      if (ld.name) rawData.title = ld.name;
      if (ld.description) rawData.description = ld.description;
      if (ld.brand?.name) rawData.brand = ld.brand.name;
      if (ld.image) rawData.imageUrl = Array.isArray(ld.image) ? ld.image[0] : ld.image;
      if (ld.offers) {
        const offer = Array.isArray(ld.offers) ? ld.offers[0] : ld.offers;
        if (offer.price) rawData.price = parseFloat(offer.price);
        if (offer.priceCurrency) rawData.currency = offer.priceCurrency;
      }
    }

    // 2. DOM fallback (source: LIVE_PAGE)
    if (!rawData.price) {
      const priceText = this.extractText(document, '[itemprop="price"], .price-main .price-characteristic');
      if (priceText) rawData.price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
    }

    return this.validateListing(rawData);
  }

  extractSearchResults(document: Document): any[] {
    return Array.from(document.querySelectorAll('[data-item-id], [data-product-id]')).map(el => ({
      itemId: el.getAttribute('data-item-id') ?? el.getAttribute('data-product-id'),
      title: el.querySelector('[data-automation-id="product-title"]')?.textContent?.trim() ?? null,
      sponsored: !!el.querySelector('[data-automation-id="sponsored-badge"]'),
    })).filter(r => r.itemId);
  }

  override extractSeller(document: Document): { name: string | null; id: string | null } | null {
    const name = this.extractText(document, '[data-automation-id="seller-name"], .seller-name');
    return { name: name ?? null, id: null };
  }

  override extractPrice(document: Document): ExtractedPrice {
    const base = super.extractPrice(document);
    if (base.amount !== null) return base;
    const text = this.extractText(document, '.price-main .price-group, [itemprop="price"]');
    return {
      amount: text ? parseFloat(text.replace(/[^0-9.]/g, '')) : null,
      currency: 'USD',
      displayText: text ?? null,
      source: 'LIVE_PAGE',
    };
  }

  override extractShipping(document: Document): ExtractedShipping {
    const text = this.extractText(document, '[data-automation-id="fulfillment-badge"], .fulfillment-shipping-text');
    return {
      isFreeShipping: text?.toLowerCase().includes('free') ?? null,
      estimatedDays: null,
      displayText: text ?? null,
    };
  }

  override extractVariants(document: Document): ExtractedVariant[] {
    return Array.from(document.querySelectorAll('[data-automation-id="variant-option"]')).map(el => ({
      name: el.closest('[data-automation-id]')?.getAttribute('data-automation-id') ?? 'variant',
      value: el.textContent?.trim() ?? '',
      available: !el.classList.contains('disabled') && !el.hasAttribute('disabled'),
    }));
  }

  override extractAttributes(document: Document): Record<string, string> {
    const attrs: Record<string, string> = {};
    document.querySelectorAll('[data-automation-id="product-specs"] tr, .product-attribute-table tr').forEach(row => {
      const cells = row.querySelectorAll('td, th');
      if (cells.length >= 2) attrs[cells[0].textContent?.trim() ?? ''] = cells[1].textContent?.trim() ?? '';
    });
    return attrs;
  }

  override extractSponsoredStatus(document: Document): boolean {
    return !!document.querySelector('.sponsored-product-label, [data-testid="sponsored-badge"]');
  }
}

export * from '../config/seoProfile';
