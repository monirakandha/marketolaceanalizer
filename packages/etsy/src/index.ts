import { BasePageAdapter, PageType, ExtractedPrice, ExtractedShipping, ExtractedVariant } from '@marketrank/marketplace-core';
import { UnifiedListing } from '@marketrank/types';

/**
 * EtsyPageAdapter — Rule 26
 * Focused exclusively on Etsy pages. Never scrape other marketplaces here.
 * Rule 25: READ-FIRST. No write operations. All data returned is for display only.
 */
export class EtsyPageAdapter extends BasePageAdapter {
  getMarketplaceName(): string {
    return 'Etsy';
  }

  detectMarketplace(url: string): boolean {
    return /etsy\.com/.test(url);
  }

  detectPageType(url: string): PageType {
    if (/\/listing\/\d+/.test(url)) return 'PRODUCT';
    if (/\/search/.test(url)) return 'SEARCH_RESULTS';
    if (/\/c\//.test(url)) return 'CATEGORY';
    if (/\/shop\//.test(url)) return 'SELLER_STORE';
    return 'UNKNOWN';
  }

  extractListing(document: Document): Partial<UnifiedListing> {
    const rawData: any = {
      marketplace: 'Etsy',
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
      if (ld.aggregateRating) {
        rawData.rating = parseFloat(ld.aggregateRating.ratingValue);
        rawData.reviewCount = parseInt(ld.aggregateRating.reviewCount, 10);
      }
    }

    // 2. DOM fallback (source: LIVE_PAGE)
    if (!rawData.title || rawData.title === document.title) {
      rawData.title = this.extractText(document, 'h1[data-buy-box-listing-title], .listing-page-title-component h1') ?? rawData.title;
    }

    return this.validateListing(rawData);
  }

  extractSearchResults(document: Document): any[] {
    return Array.from(document.querySelectorAll('[data-listing-id]')).map(el => ({
      listingId: el.getAttribute('data-listing-id'),
      title: el.querySelector('.v2-listing-card__title, .listing-link')?.textContent?.trim() ?? null,
      price: el.querySelector('.currency-value')?.textContent?.trim() ?? null,
      sponsored: !!el.querySelector('.sponsored-badge, [data-sponsored]'),
    })).filter(r => r.listingId);
  }

  override extractSeller(document: Document): { name: string | null; id: string | null } | null {
    const shopLink = document.querySelector('a[href*="/shop/"]');
    const name = shopLink?.textContent?.trim() ?? this.extractText(document, '.shop-name-and-title-container .title') ?? null;
    const id = shopLink?.getAttribute('href')?.match(/\/shop\/([^/?]+)/)?.[1] ?? null;
    return { name, id };
  }

  override extractPrice(document: Document): ExtractedPrice {
    const base = super.extractPrice(document);
    if (base.amount !== null) return base;
    const text = this.extractText(document, 'p[data-buy-box-region="price"] .currency-value, .wt-text-title-03');
    const symbol = this.extractText(document, '.currency-symbol');
    return {
      amount: text ? parseFloat(text.replace(/[^0-9.]/g, '')) : null,
      currency: symbol ?? null,
      displayText: text ? `${symbol ?? ''}${text}` : null,
      source: 'LIVE_PAGE',
    };
  }

  override extractImages(document: Document): string[] {
    const base = super.extractImages(document);
    if (base.length > 0) return base;
    return Array.from(document.querySelectorAll('[data-src-zoom-image], .carousel-pane img[src]')).map(
      el => el.getAttribute('data-src-zoom-image') ?? el.getAttribute('src') ?? ''
    ).filter(Boolean);
  }

  override extractVariants(document: Document): ExtractedVariant[] {
    return Array.from(document.querySelectorAll('select[id^="variation-selector"] option')).map(el => ({
      name: el.closest('select')?.previousElementSibling?.textContent?.trim() ?? 'variant',
      value: el.textContent?.trim() ?? '',
      available: !el.hasAttribute('disabled'),
    })).filter(v => v.value && v.value !== 'Select an option');
  }

  override extractShipping(document: Document): ExtractedShipping {
    const text = this.extractText(document, '[data-buy-box-region="shipping"] .wt-text-body-01, .shipping-cost');
    return {
      isFreeShipping: text?.toLowerCase().includes('free') ?? null,
      estimatedDays: null,
      displayText: text ?? null,
    };
  }

  override extractAttributes(document: Document): Record<string, string> {
    const attrs: Record<string, string> = {};
    document.querySelectorAll('.wt-display-flex-xs.wt-flex-direction-column .wt-text-body-01').forEach(el => {
      const label = el.previousElementSibling?.textContent?.trim();
      const value = el.textContent?.trim();
      if (label && value) attrs[label] = value;
    });
    return attrs;
  }

  override extractBreadcrumbs(document: Document): string[] {
    const base = super.extractBreadcrumbs(document);
    if (base.length > 0) return base;
    return Array.from(document.querySelectorAll('nav[aria-label="breadcrumb"] a, .wt-breadcrumb a'))
      .map(el => el.textContent?.trim() ?? '')
      .filter(Boolean);
  }

  override extractSponsoredStatus(document: Document): boolean {
    return !!document.querySelector('.wt-icon--ad, .ad-indicator, [data-wt-ad-info-button]');
  }
}

export * from '../config/seoProfile';
