import { BasePageAdapter, PageType, ExtractedPrice, ExtractedShipping, ExtractedVariant } from '@marketrank/marketplace-core';
import { UnifiedListing } from '@marketrank/types';

/**
 * AmazonPageAdapter — Rule 26
 * Focused exclusively on Amazon pages. Never scrape other marketplaces here.
 * Rule 25: READ-FIRST. No write operations. All data returned is for display only.
 */
export class AmazonPageAdapter extends BasePageAdapter {
  getMarketplaceName(): string {
    return 'Amazon';
  }

  detectMarketplace(url: string): boolean {
    return /amazon\.(com|co\.uk|de|fr|co\.jp|in|ca|com\.au|com\.mx)/.test(url);
  }

  detectPageType(url: string): PageType {
    if (/\/dp\/[A-Z0-9]{10}/.test(url)) return 'PRODUCT';
    if (/\/s\?/.test(url) || /\/s\//.test(url)) return 'SEARCH_RESULTS';
    if (/\/b\//.test(url)) return 'CATEGORY';
    if (/\/sp\?/.test(url) || /seller=/.test(url)) return 'SELLER_STORE';
    return 'UNKNOWN';
  }

  extractListing(document: Document): Partial<UnifiedListing> {
    const rawData: any = {
      marketplace: 'Amazon',
      url: document.location.href,
      title: document.title,
    };

    // 1. High-fidelity via Schema.org / JSON-LD (source: STRUCTURED_DATA)
    const ld = this.extractJsonLd(document);
    if (ld) {
      if (ld.name) rawData.title = ld.name;
      if (ld.description) rawData.description = ld.description;
      if (ld.brand?.name) rawData.brand = ld.brand.name;
      if (ld.image) rawData.imageUrl = Array.isArray(ld.image) ? ld.image[0] : ld.image;
      if (ld.aggregateRating) {
        rawData.rating = parseFloat(ld.aggregateRating.ratingValue);
        rawData.reviewCount = parseInt(ld.aggregateRating.reviewCount, 10);
      }
      if (ld.offers) {
        const offer = Array.isArray(ld.offers) ? ld.offers[0] : ld.offers;
        if (offer.price) rawData.price = parseFloat(offer.price);
        if (offer.priceCurrency) rawData.currency = offer.priceCurrency;
        if (offer.availability) rawData.availability = offer.availability;
      }
    }

    // 2. Fallback DOM (source: LIVE_PAGE)
    if (!rawData.price) {
      const priceText = this.extractText(document, '.a-price .a-offscreen');
      if (priceText) rawData.price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
    }
    if (!rawData.description) {
      const bullets = Array.from(document.querySelectorAll('#feature-bullets li span.a-list-item'))
        .map(el => el.textContent?.trim())
        .filter(text => text && text.length > 5);
      if (bullets.length > 0) {
        rawData.description = bullets.join('\n');
        rawData.attributes = { bullet_points: bullets.join('|') };
      }
    }

    return this.validateListing(rawData);
  }

  extractSearchResults(document: Document): any[] {
    return Array.from(document.querySelectorAll('[data-asin]')).map(el => ({
      asin: el.getAttribute('data-asin'),
      title: el.querySelector('h2 span')?.textContent?.trim() ?? null,
      sponsored: !!el.querySelector('[data-component-type="sp-sponsored-result"]'),
    })).filter(r => r.asin);
  }

  override extractSeller(document: Document): { name: string | null; id: string | null } | null {
    const name = this.extractText(document, '#sellerProfileTriggerId, #bylineInfo');
    const soldByLink = document.querySelector('#merchant-info a, #tabular-buybox-seller-name a');
    const id = soldByLink?.getAttribute('href')?.match(/seller=([A-Z0-9]+)/)?.[1] ?? null;
    return { name: name ?? null, id };
  }

  override extractPrice(document: Document): ExtractedPrice {
    const base = super.extractPrice(document);
    if (base.amount !== null) return base;
    const priceText = this.extractText(document, '.a-price .a-offscreen, #priceblock_ourprice, #priceblock_dealprice');
    return {
      amount: priceText ? parseFloat(priceText.replace(/[^0-9.]/g, '')) : null,
      currency: null,
      displayText: priceText ?? null,
      source: 'LIVE_PAGE',
    };
  }

  override extractImages(document: Document): string[] {
    const base = super.extractImages(document);
    if (base.length > 0) return base;
    const imgScript = Array.from(document.querySelectorAll('script')).find(s => s.textContent?.includes('colorImages'));
    if (imgScript) {
      const matches = imgScript.textContent?.match(/"hiRes":"([^"]+)"/g) ?? [];
      return matches.map(m => m.replace(/"hiRes":"(.+)"/, '$1'));
    }
    return [];
  }

  override extractVariants(document: Document): ExtractedVariant[] {
    return Array.from(document.querySelectorAll('#variation_size_name li, #variation_color_name li')).map(el => ({
      name: el.closest('[id^="variation"]')?.getAttribute('id')?.replace('variation_', '') ?? 'variant',
      value: el.getAttribute('title') ?? el.textContent?.trim() ?? '',
      available: !el.classList.contains('unavailable'),
    }));
  }

  override extractShipping(document: Document): ExtractedShipping {
    const text = this.extractText(document, '#mir-layout-DELIVERY_BLOCK, #deliveryMessageMirId, #amazonGlobal_feature_div');
    return {
      isFreeShipping: text?.toLowerCase().includes('free') ?? null,
      estimatedDays: null,
      displayText: text ?? null,
    };
  }

  override extractAttributes(document: Document): Record<string, string> {
    const attrs: Record<string, string> = {};
    document.querySelectorAll('#productDetails_techSpec_section_1 tr, #detailBullets_feature_div li').forEach(row => {
      const key = row.querySelector('th, .a-text-bold')?.textContent?.trim().replace(/[:\u200f]/g, '');
      const val = row.querySelector('td, .a-list-item')?.textContent?.trim();
      if (key && val) attrs[key] = val;
    });
    return attrs;
  }

  override extractRelatedProducts(document: Document): any[] {
    return Array.from(document.querySelectorAll('#sp-related-products .a-carousel li[data-asin]')).map(el => ({
      asin: el.getAttribute('data-asin'),
      title: el.querySelector('.p13n-sc-truncate')?.textContent?.trim() ?? null,
    })).filter(r => r.asin);
  }

  override extractSponsoredStatus(document: Document): boolean {
    return !!document.querySelector('[data-component-type="sp-sponsored-result"], .s-sponsored-label-info-icon');
  }
}

export * from '../config/seoProfile';

