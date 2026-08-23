import { UnifiedListing, UnifiedListingSchema } from '@marketrank/types';
import { JsonLdExtractor } from './extractors/JsonLdExtractor';
import { ExtractionDebugInfo } from './types';

export const ProductSchema = UnifiedListingSchema;

// ─────────────────────────────────────────────────────────────────────────────
// Rule 26 — BROWSER MARKETPLACE ADAPTERS
// Each adapter is focused on ONE marketplace. Never create one giant script.
// ─────────────────────────────────────────────────────────────────────────────

export type PageType = 'PRODUCT' | 'SEARCH_RESULTS' | 'CATEGORY' | 'SELLER_STORE' | 'UNKNOWN';

export interface ExtractedPrice {
  amount: number | null;
  currency: string | null;
  displayText: string | null;
  source: 'STRUCTURED_DATA' | 'LIVE_PAGE';
}

export interface ExtractedReview {
  rating: number | null;
  reviewCount: number | null;
  source: 'STRUCTURED_DATA' | 'LIVE_PAGE';
}

export interface ExtractedVariant {
  name: string;
  value: string;
  available: boolean;
}

export interface ExtractedShipping {
  isFreeShipping: boolean | null;
  estimatedDays: number | null;
  displayText: string | null;
}

export interface MarketplaceAdapter {
  detectMarketplace(url: string): boolean;
  detectPageType(url: string): PageType;
  extractListing(document: Document): Partial<UnifiedListing>;
  extractSearchResults(document: Document): any[];
  extractSeller(document: Document): { name: string | null; id: string | null } | null;
  extractPrice(document: Document): ExtractedPrice;
  extractReviews(document: Document): ExtractedReview;
  extractImages(document: Document): string[];
  extractVariants(document: Document): ExtractedVariant[];
  extractShipping(document: Document): ExtractedShipping;
  extractBreadcrumbs(document: Document): string[];
  extractStructuredData(document: Document): any[];
  extractVisibleText(document: Document): string;
  extractAttributes(document: Document): Record<string, string>;
  extractRelatedProducts(document: Document): any[];
  extractSponsoredStatus(document: Document): boolean;
  getMarketplaceName(): string;
}

export abstract class BasePageAdapter implements MarketplaceAdapter {
  protected debug: ExtractionDebugInfo = {
    adapterName: this.constructor.name,
    matchedSelectors: [],
    missingElements: [],
    extractionStatus: 'SUCCESS',
    structuredData: [],
    errors: [],
  };

  abstract getMarketplaceName(): string;
  abstract detectMarketplace(url: string): boolean;
  abstract detectPageType(url: string): PageType;
  abstract extractListing(document: Document): Partial<UnifiedListing>;
  abstract extractSearchResults(document: Document): any[];

  // ── Shared helpers ──────────────────────────────────────────────────────────

  protected extractText(document: Document, selector: string, label?: string): string | undefined {
    const el = document.querySelector(selector);
    const id = label || selector;
    if (el) {
      this.debug.matchedSelectors.push(id);
      return el.textContent?.trim() || undefined;
    } else {
      this.debug.missingElements.push(id);
      return undefined;
    }
  }

  protected extractTextFallback(document: Document, selectors: string[], label?: string): string | undefined {
    const id = label || selectors[0];
    for (const selector of selectors) {
      const el = document.querySelector(selector);
      if (el && el.textContent?.trim()) {
        this.debug.matchedSelectors.push(`${id} (matched: ${selector})`);
        return el.textContent.trim();
      }
    }
    this.debug.missingElements.push(id);
    return undefined;
  }

  protected extractJsonLd(document: Document): any | null {
    const data = JsonLdExtractor.extractProduct(document);
    if (data && !this.debug.structuredData.includes(data)) {
      this.debug.structuredData.push(data);
    }
    return data;
  }

  protected validateListing(data: any): Partial<UnifiedListing> {
    try {
      const listing = ProductSchema.parse(data) as Partial<UnifiedListing>;
      
      // Inject debug info into rawMarketplaceData
      listing.rawMarketplaceData = listing.rawMarketplaceData || {};
      listing.rawMarketplaceData.debugInfo = { ...this.debug };
      
      return listing;
    } catch (e: any) {
      this.debug.errors.push(`Validation failed: ${e.errors[0]?.message}`);
      this.debug.extractionStatus = 'FAILED';
      console.error('Validation failed for extracted listing:', e.errors);
      
      // Still return the invalid data but attach the failure debug info
      data.rawMarketplaceData = data.rawMarketplaceData || {};
      data.rawMarketplaceData.debugInfo = { ...this.debug };
      return data;
    }
  }

  // ── Default implementations (adapters may override) ─────────────────────────

  extractSeller(_document: Document): { name: string | null; id: string | null } | null {
    return null;
  }

  extractPrice(document: Document): ExtractedPrice {
    const ld = this.extractJsonLd(document);
    if (ld?.offers) {
      const offer = Array.isArray(ld.offers) ? ld.offers[0] : ld.offers;
      return {
        amount: offer.price ? parseFloat(offer.price) : null,
        currency: offer.priceCurrency ?? null,
        displayText: offer.price ? `${offer.priceCurrency ?? ''} ${offer.price}` : null,
        source: 'STRUCTURED_DATA',
      };
    }
    return { amount: null, currency: null, displayText: null, source: 'LIVE_PAGE' };
  }

  extractReviews(document: Document): ExtractedReview {
    const ld = this.extractJsonLd(document);
    if (ld?.aggregateRating) {
      return {
        rating: parseFloat(ld.aggregateRating.ratingValue) ?? null,
        reviewCount: parseInt(ld.aggregateRating.reviewCount, 10) ?? null,
        source: 'STRUCTURED_DATA',
      };
    }
    return { rating: null, reviewCount: null, source: 'LIVE_PAGE' };
  }

  extractImages(document: Document): string[] {
    const ld = this.extractJsonLd(document);
    if (ld?.image) {
      return Array.isArray(ld.image) ? ld.image : [ld.image];
    }
    return [];
  }

  extractVariants(_document: Document): ExtractedVariant[] {
    return [];
  }

  extractShipping(_document: Document): ExtractedShipping {
    return { isFreeShipping: null, estimatedDays: null, displayText: null };
  }

  extractBreadcrumbs(document: Document): string[] {
    const ld = this.extractJsonLd(document);
    if (ld?.breadcrumb?.itemListElement) {
      return ld.breadcrumb.itemListElement.map((e: any) => e.name ?? '').filter(Boolean);
    }
    return [];
  }

  extractStructuredData(document: Document): any[] {
    const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
    const parsed = scripts.map(s => { try { return JSON.parse(s.textContent ?? ''); } catch { return null; } }).filter(Boolean);
    parsed.forEach(p => {
      if (!this.debug.structuredData.includes(p)) this.debug.structuredData.push(p);
    });
    return parsed;
  }

  extractVisibleText(document: Document): string {
    return document.body?.innerText?.trim() ?? '';
  }

  extractAttributes(_document: Document): Record<string, string> {
    return {};
  }

  extractRelatedProducts(_document: Document): any[] {
    return [];
  }

  extractSponsoredStatus(_document: Document): boolean {
    return false;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Rule 28 — PAGE TYPES: page-specific actions
// ─────────────────────────────────────────────────────────────────────────────

export interface PageAction {
  /** Machine-readable action key */
  id: string;
  /** Human-readable label for UI buttons */
  label: string;
  /** Short description shown in tooltips / action panels */
  description: string;
  /** Icon hint (emoji or icon name) */
  icon: string;
}

export interface PageDiagnostics {
  pageType: PageType;
  marketplace: string;
  url: string;
  actions: PageAction[];
  /** When pageType is UNKNOWN, this contains guidance for the user */
  unsupportedMessage?: string;
}

/**
 * Returns the available page-specific actions for a detected page type.
 *
 * PRODUCT       → Analyze Listing
 * SEARCH_RESULTS → Analyze Market
 * CATEGORY      → Analyze Market (same action set)
 * SELLER_STORE  → Store Snapshot
 * UNKNOWN       → Unsupported-state diagnostics
 */
export function getPageActions(pageType: PageType): PageAction[] {
  switch (pageType) {
    case 'PRODUCT':
      return [
        { id: 'analyze_listing', label: 'Analyze Listing', description: 'Run full SEO analysis on this product listing.', icon: '🔍' },
      ];
    case 'SEARCH_RESULTS':
      return [
        { id: 'analyze_market', label: 'Analyze Market', description: 'Analyze competitive landscape for this search query.', icon: '📊' },
      ];
    case 'CATEGORY':
      return [
        { id: 'analyze_market', label: 'Analyze Market', description: 'Analyze category-level market trends.', icon: '📊' },
      ];
    case 'SELLER_STORE':
      return [
        { id: 'store_snapshot', label: 'Store Snapshot', description: 'Capture a snapshot of this seller\'s storefront when possible.', icon: '🏪' },
      ];
    case 'UNKNOWN':
    default:
      return [];
  }
}

/**
 * Build full page diagnostics for a given URL using the appropriate adapter.
 */
export function buildPageDiagnostics(adapter: MarketplaceAdapter, url: string): PageDiagnostics {
  const pageType = adapter.detectPageType(url);
  const actions = getPageActions(pageType);
  const diag: PageDiagnostics = {
    pageType,
    marketplace: adapter.getMarketplaceName(),
    url,
    actions,
  };

  if (pageType === 'UNKNOWN') {
    diag.unsupportedMessage =
      `This page type on ${adapter.getMarketplaceName()} is not currently supported. ` +
      `MarketRank works best on Product, Search Results, Category, and Seller Store pages. ` +
      `Navigate to a supported page to enable analysis actions.`;
  }

  return diag;
}

export { JsonLdExtractor };
export * from './PageObserver';
export * from './types';
export type { PageChangeCallback, PageObserverConfig } from './PageObserver';
export * from './competitor-discovery';
export * from './db/LocalDatabase';
export * from './services/SyncService';
