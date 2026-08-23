import { BasePageAdapter, PageType, ExtractedPrice, ExtractedShipping, ExtractedVariant } from '@marketrank/marketplace-core';
import { UnifiedListing } from '@marketrank/types';

/**
 * AliExpressPageAdapter — Rule 26
 * Focused exclusively on AliExpress pages. Never scrape other marketplaces here.
 * Rule 25: READ-FIRST. No write operations. All data returned is for display only.
 */
export class AliExpressPageAdapter extends BasePageAdapter {
  getMarketplaceName(): string {
    return 'AliExpress';
  }

  detectMarketplace(url: string): boolean {
    return /aliexpress\.(com|ru|us)/.test(url);
  }

  detectPageType(url: string): PageType {
    if (/\/item\//.test(url)) return 'PRODUCT';
    if (/\/wholesale/.test(url) || /\/af\/search/.test(url) || /\?SearchText=/.test(url)) return 'SEARCH_RESULTS';
    if (/\/category\//.test(url)) return 'CATEGORY';
    if (/\/store\//.test(url)) return 'SELLER_STORE';
    return 'UNKNOWN';
  }

  extractListing(document: Document): Partial<UnifiedListing> {
    const rawData: any = {
      marketplace: 'AliExpress',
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

    // 2. DOM fallback — AliExpress embeds product data in window.__runParams__ or inline JSON
    if (!rawData.price || !rawData.title) {
      const scripts = Array.from(document.querySelectorAll('script')).find(
        s => s.textContent?.includes('window.runParams') || s.textContent?.includes('window.__runParams__')
      );
      if (scripts?.textContent) {
        const match = scripts.textContent.match(/"originPrice"\s*:\s*([\d.]+)/);
        if (match) rawData.price = parseFloat(match[1]) / 100; // AliExpress stores in cents
        const titleMatch = scripts.textContent.match(/"subject"\s*:\s*"([^"]+)"/);
        if (titleMatch && !rawData.title) rawData.title = titleMatch[1];
      }
    }

    return this.validateListing(rawData);
  }

  extractSearchResults(document: Document): any[] {
    return Array.from(document.querySelectorAll('[data-product-id], .product-item')).map(el => ({
      productId: el.getAttribute('data-product-id') ?? null,
      title: el.querySelector('.product-title, h1, h3')?.textContent?.trim() ?? null,
      price: el.querySelector('.product-price-value, .price-current')?.textContent?.trim() ?? null,
      sponsored: !!el.querySelector('[data-ad-id], .ad-label'),
    })).filter(r => r.productId || r.title);
  }

  override extractSeller(document: Document): { name: string | null; id: string | null } | null {
    const name = this.extractText(document, '.shop-name a, .store-name');
    const storeLink = document.querySelector('a[href*="/store/"]');
    const id = storeLink?.getAttribute('href')?.match(/\/store\/(\d+)/)?.[1] ?? null;
    return { name: name ?? null, id };
  }

  override extractPrice(document: Document): ExtractedPrice {
    const base = super.extractPrice(document);
    if (base.amount !== null) return base;
    const text = this.extractText(document, '.product-price-value, .uniform-banner-box-price, .price-current');
    return {
      amount: text ? parseFloat(text.replace(/[^0-9.]/g, '')) : null,
      currency: null,
      displayText: text ?? null,
      source: 'LIVE_PAGE',
    };
  }

  override extractImages(document: Document): string[] {
    const base = super.extractImages(document);
    if (base.length > 0) return base;
    return Array.from(document.querySelectorAll('.images-view-item img, .slider-item img')).map(
      el => el.getAttribute('src') ?? ''
    ).filter(src => src && !src.startsWith('data:'));
  }

  override extractVariants(document: Document): ExtractedVariant[] {
    const variants: ExtractedVariant[] = [];
    document.querySelectorAll('.sku-prop').forEach(group => {
      const name = group.querySelector('.sku-title')?.textContent?.trim() ?? 'variant';
      group.querySelectorAll('.sku-item').forEach(item => {
        variants.push({
          name,
          value: item.getAttribute('title') ?? item.textContent?.trim() ?? '',
          available: !item.classList.contains('item-disabled'),
        });
      });
    });
    return variants;
  }

  override extractShipping(document: Document): ExtractedShipping {
    const text = this.extractText(document, '.product-shipping-line, .dynamic-shipping-line');
    return {
      isFreeShipping: text?.toLowerCase().includes('free') ?? null,
      estimatedDays: null,
      displayText: text ?? null,
    };
  }

  override extractAttributes(document: Document): Record<string, string> {
    const attrs: Record<string, string> = {};
    document.querySelectorAll('.product-property-item, .detail-prop-item').forEach(el => {
      const key = el.querySelector('.item-title, .property-title')?.textContent?.trim();
      const val = el.querySelector('.item-content, .property-desc')?.textContent?.trim();
      if (key && val) attrs[key] = val;
    });
    return attrs;
  }

  override extractSponsoredStatus(document: Document): boolean {
    return !!document.querySelector('.sponsored-item, [class*="sponsored-text"]');
  }
}

export * from '../config/seoProfile';
