import { BasePageAdapter, PageType, ExtractedPrice, ExtractedShipping, ExtractedVariant } from '@marketrank/marketplace-core';
import { UnifiedListing } from '@marketrank/types';

/**
 * AlibabaPageAdapter — Rule 26
 * Focused exclusively on Alibaba.com (B2B) pages. Never scrape other marketplaces here.
 * Rule 25: READ-FIRST. No write operations. All data returned is for display only.
 */
export class AlibabaPageAdapter extends BasePageAdapter {
  getMarketplaceName(): string {
    return 'Alibaba.com';
  }

  detectMarketplace(url: string): boolean {
    return /alibaba\.com/.test(url) && !/aliexpress\.com/.test(url);
  }

  detectPageType(url: string): PageType {
    if (/\/product-detail\//.test(url)) return 'PRODUCT';
    if (/\/trade\/search/.test(url) || /\/products\//.test(url)) return 'SEARCH_RESULTS';
    if (/\/category\//.test(url)) return 'CATEGORY';
    if (/\/company\//.test(url) || /\/trade\/companyprofile/.test(url)) return 'SELLER_STORE';
    return 'UNKNOWN';
  }

  extractListing(document: Document): Partial<UnifiedListing> {
    const rawData: any = {
      marketplace: 'Alibaba.com',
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
    if (!rawData.title || rawData.title === document.title) {
      rawData.title = this.extractText(document, 'h1.product-name, .module-pdp-main h1') ?? rawData.title;
    }
    if (!rawData.price) {
      const priceText = this.extractText(document, '.price-main-wrap .price, .price-original');
      if (priceText) rawData.price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
    }

    return this.validateListing(rawData);
  }

  extractSearchResults(document: Document): any[] {
    return Array.from(document.querySelectorAll('[data-pid], .organic-list-offer')).map(el => ({
      productId: el.getAttribute('data-pid') ?? null,
      title: el.querySelector('.title, .subject')?.textContent?.trim() ?? null,
      price: el.querySelector('.price, .price-range')?.textContent?.trim() ?? null,
      sponsored: !!el.querySelector('.p4p-mark, [data-p4p]'),
    })).filter(r => r.productId || r.title);
  }

  override extractSeller(document: Document): { name: string | null; id: string | null } | null {
    const name = this.extractText(document, '.company-name a, .supplier-name');
    const companyLink = document.querySelector('a[href*="/company/"]');
    const id = companyLink?.getAttribute('href')?.match(/\/company\/([^/?]+)/)?.[1] ?? null;
    return { name: name ?? null, id };
  }

  override extractPrice(document: Document): ExtractedPrice {
    const base = super.extractPrice(document);
    if (base.amount !== null) return base;
    // Alibaba often shows price ranges (MOQ-based tiered pricing)
    const text = this.extractText(document, '.price-main-wrap .price, .price-range');
    return {
      amount: text ? parseFloat(text.replace(/[^0-9.]/g, '')) : null,
      currency: 'USD',
      displayText: text ?? null,
      source: 'LIVE_PAGE',
    };
  }

  override extractImages(document: Document): string[] {
    const base = super.extractImages(document);
    if (base.length > 0) return base;
    return Array.from(document.querySelectorAll('.detail-photo-item img, .image-view-item img')).map(
      el => el.getAttribute('src') ?? ''
    ).filter(src => src && !src.startsWith('data:'));
  }

  override extractVariants(document: Document): ExtractedVariant[] {
    const variants: ExtractedVariant[] = [];
    document.querySelectorAll('.sku-item-list').forEach(group => {
      const name = group.closest('[data-sku-name]')?.getAttribute('data-sku-name') ?? 'variant';
      group.querySelectorAll('li').forEach(item => {
        variants.push({
          name,
          value: item.getAttribute('title') ?? item.textContent?.trim() ?? '',
          available: !item.classList.contains('disable'),
        });
      });
    });
    return variants;
  }

  override extractShipping(document: Document): ExtractedShipping {
    const text = this.extractText(document, '.shipping-info, .logistics-item, [data-role="shipping"]');
    return {
      isFreeShipping: text?.toLowerCase().includes('free') ?? null,
      estimatedDays: null,
      displayText: text ?? null,
    };
  }

  override extractAttributes(document: Document): Record<string, string> {
    const attrs: Record<string, string> = {};
    document.querySelectorAll('.product-prop-list li, .attribute-list .attribute-item').forEach(el => {
      const key = el.querySelector('.attr-name, strong')?.textContent?.trim().replace(/:$/, '');
      const val = el.querySelector('.attr-value, span:last-child')?.textContent?.trim();
      if (key && val) attrs[key] = val;
    });
    return attrs;
  }

  override extractRelatedProducts(document: Document): any[] {
    return Array.from(document.querySelectorAll('.similar-offer-item, [data-pid].recommend-item')).map(el => ({
      productId: el.getAttribute('data-pid') ?? null,
      title: el.querySelector('.title, .subject')?.textContent?.trim() ?? null,
    })).filter(r => r.productId || r.title);
  }

  override extractSponsoredStatus(document: Document): boolean {
    return !!document.querySelector('.ad-label, [data-spm="sponsored"]');
  }
}

export * from '../config/seoProfile';
