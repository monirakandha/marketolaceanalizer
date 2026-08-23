import { BasePageAdapter, PageType, ExtractedPrice, ExtractedShipping, ExtractedVariant, ExtractedReview } from '@marketrank/marketplace-core';
import { UnifiedListing } from '@marketrank/types';

/**
 * EbayPageAdapter — Rule 26
 * Focused exclusively on eBay pages. Never scrape other marketplaces here.
 * Rule 25: READ-FIRST. No write operations. All data returned is for display only.
 */
export class EbayPageAdapter extends BasePageAdapter {
  getMarketplaceName(): string {
    return 'eBay';
  }

  detectMarketplace(url: string): boolean {
    return /ebay\.(com|co\.uk|de|fr|com\.au|ca|it|es)/.test(url);
  }

  detectPageType(url: string): PageType {
    if (/\/itm\//.test(url)) return 'PRODUCT';
    if (/\/sch\//.test(url)) return 'SEARCH_RESULTS';
    if (/\/b\//.test(url)) return 'CATEGORY';
    if (/\/str\//.test(url) || /\/usr\//.test(url)) return 'SELLER_STORE';
    return 'UNKNOWN';
  }

  extractListing(document: Document): Partial<UnifiedListing> {
    const rawData: any = {
      marketplace: 'eBay',
      url: document.location.href,
      title: document.title,
    };

    // 1. Structured data first (source: STRUCTURED_DATA)
    const ld = this.extractJsonLd(document);
    if (ld) {
      if (ld.name) rawData.title = ld.name;
      if (ld.description) rawData.description = ld.description;
      if (ld.brand?.name) rawData.brand = ld.brand.name;
      if (ld.image) rawData.images = Array.isArray(ld.image) ? ld.image : [ld.image];
      if (ld.itemCondition) rawData.condition = ld.itemCondition;
    }

    // 2. DOM fallback (source: LIVE_PAGE)
    if (!rawData.title || rawData.title === document.title) {
      rawData.title = this.extractTextFallback(document, [
        '[itemprop="name"]',
        '[data-testid="item-title"]',
        'h1.x-item-title__mainTitle',
        '#itemTitle'
      ], 'Title') ?? rawData.title;
    }
    
    if (!rawData.description) {
      rawData.description = this.extractTextFallback(document, [
        '[itemprop="description"]',
        'meta[property="og:description"]',
        'meta[name="description"]',
        '#ds_div',
        '.itemAttr'
      ], 'Description');
      if (rawData.description?.includes('content="')) {
         // handle meta tags correctly
         const el = document.querySelector('meta[property="og:description"], meta[name="description"]');
         rawData.description = el?.getAttribute('content') || rawData.description;
      }
    }

    if (!rawData.condition) {
      rawData.condition = this.extractTextFallback(document, [
        '[itemprop="itemCondition"]',
        '[data-testid="item-condition"]',
        '.x-item-condition-value .ux-textspans',
        '#vi-itm-cond'
      ], 'Condition');
    }

    // Sold quantity
    const soldText = this.extractTextFallback(document, [
        '[data-testid="quantity-sold"]',
        '.d-quantity__availability',
        '.vi-qtyS-tc-display'
    ], 'SoldCount');
    if (soldText) {
      const match = soldText.match(/([\d,]+)/);
      if (match) rawData.soldCount = parseInt(match[1].replace(/,/g, ''), 10);
    }

    // Helpers
    const seller = this.extractSeller(document);
    if (seller?.name) rawData.sellerName = seller.name;
    
    const price = this.extractPrice(document);
    if (price.amount !== null) rawData.price = price.amount;
    if (price.currency) rawData.currency = price.currency;

    const shipping = this.extractShipping(document);
    rawData.delivery = {
      isFreeShipping: shipping.isFreeShipping,
      shippingText: shipping.displayText
    };

    const reviews = this.extractReviews(document);
    if (reviews.rating !== null) rawData.rating = reviews.rating;
    if (reviews.reviewCount !== null) rawData.reviewCount = reviews.reviewCount;

    rawData.attributes = this.extractAttributes(document);
    rawData.variants = this.extractVariants(document);
    rawData.breadcrumbs = this.extractBreadcrumbs(document);
    rawData.sponsoredStatus = this.extractSponsoredStatus(document);
    
    const images = this.extractImages(document);
    if (images.length > 0) rawData.images = images;

    return this.validateListing(rawData);
  }

  extractSearchResults(document: Document): any[] {
    return Array.from(document.querySelectorAll('.s-item')).map(el => ({
      itemId: el.querySelector('[data-item-id]')?.getAttribute('data-item-id') ?? null,
      title: el.querySelector('.s-item__title')?.textContent?.trim() ?? null,
      price: el.querySelector('.s-item__price')?.textContent?.trim() ?? null,
      sponsored: !!el.querySelector('.s-item__title--sponsored'),
    })).filter(r => r.title && r.title !== 'Shop on eBay');
  }

  override extractSeller(document: Document): { name: string | null; id: string | null } | null {
    const name = this.extractTextFallback(document, [
      '[data-testid="seller-name"]',
      '.ux-seller-section__item--seller a',
      '#ds_div .mbg-nw'
    ], 'SellerName');
    return { name: name ?? null, id: null };
  }

  override extractPrice(document: Document): ExtractedPrice {
    const base = super.extractPrice(document);
    if (base.amount !== null) return base;
    const text = this.extractTextFallback(document, [
      '[itemprop="price"]',
      '[data-testid="prcIsum"]',
      '#prcIsum',
      '.x-price-primary span.ux-textspans'
    ], 'Price');
    
    // check if we got it from a content attribute
    let finalAmount = null;
    const metaPrice = document.querySelector('[itemprop="price"]');
    if (metaPrice && metaPrice.getAttribute('content')) {
        finalAmount = parseFloat(metaPrice.getAttribute('content')!);
    } else if (text) {
        finalAmount = parseFloat(text.replace(/[^0-9.]/g, ''));
    }

    return {
      amount: isNaN(finalAmount as number) ? null : finalAmount,
      currency: document.querySelector('[itemprop="priceCurrency"]')?.getAttribute('content') || null,
      displayText: text ?? null,
      source: 'LIVE_PAGE',
    };
  }

  override extractShipping(document: Document): ExtractedShipping {
    const text = this.extractTextFallback(document, [
      '[data-testid="shipping-cost"]',
      '#fshippingCost',
      '.ux-labels-values__values .ux-textspans--BOLD'
    ], 'ShippingCost');
    return {
      isFreeShipping: text?.toLowerCase().includes('free') ?? null,
      estimatedDays: null,
      displayText: text ?? null,
    };
  }

  override extractVariants(document: Document): ExtractedVariant[] {
    return Array.from(document.querySelectorAll('.x-msku__select-box option'))
      .filter(el => {
        const val = el.textContent?.trim()?.toLowerCase() ?? '';
        return val && !val.startsWith('select');
      })
      .map(el => ({
        name: el.closest('select')?.getAttribute('aria-label') ?? 'variant',
        value: el.textContent?.trim() ?? '',
        available: !el.hasAttribute('disabled'),
      }));
  }

  override extractAttributes(document: Document): Record<string, string> {
    const attrs: Record<string, string> = {};
    document.querySelectorAll('.ux-labels-values__row, .itemAttr tr').forEach(row => {
      const key = row.querySelector('.ux-labels-values__labels .ux-textspans, .attrLabels, .ux-labels-values__labels')?.textContent?.trim().replace(/:$/, '');
      const val = row.querySelector('.ux-labels-values__values .ux-textspans, .ux-labels-values__values, td:last-child')?.textContent?.trim();
      if (key && val) attrs[key] = val;
    });
    return attrs;
  }

  override extractSponsoredStatus(document: Document): boolean {
    return !!document.querySelector('.s-sponsored-label-info-icon');
  }

  override extractImages(document: Document): string[] {
    const base = super.extractImages(document);
    const images = Array.from(document.querySelectorAll('.ux-image-filmstrip-carousel-item img'))
      .map(img => img.getAttribute('src') ?? img.getAttribute('data-src') ?? '')
      .filter(Boolean);
    return Array.from(new Set([...base, ...images]));
  }

  override extractReviews(document: Document): ExtractedReview {
    const base = super.extractReviews(document);
    if (base.rating !== null) return base;
    
    const countText = this.extractTextFallback(document, [
      '[data-testid="review-count"]',
      '.x-sellercard-atf__about-seller .ux-textspans'
    ], 'ReviewCount');
    
    const ratingText = this.extractTextFallback(document, [
      '[itemprop="ratingValue"]',
      '[data-testid="rating-value"]',
      '.x-sellercard-atf__data-item-wrapper'
    ], 'RatingValue');
    
    return {
      rating: ratingText ? parseFloat(ratingText.replace(/[^0-9.]/g, '')) : null,
      reviewCount: countText ? parseInt(countText.replace(/[^0-9]/g, ''), 10) : null,
      source: 'LIVE_PAGE',
    };
  }

  override extractRelatedProducts(document: Document): any[] {
    const related = Array.from(document.querySelectorAll('.s-item, .merch-carousel-item'));
    return related.map(el => ({
      title: el.querySelector('.s-item__title, .merch-item-title')?.textContent?.trim() ?? null,
      price: el.querySelector('.s-item__price, .merch-item-price')?.textContent?.trim() ?? null,
      url: el.querySelector('a')?.getAttribute('href') ?? null,
    })).filter(r => r.title && r.url);
  }
}

export * from '../config/seoProfile';
