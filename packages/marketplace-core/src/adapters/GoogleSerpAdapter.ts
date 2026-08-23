import { BasePageAdapter, PageType, ExtractedPrice, ExtractedReview, ExtractedVariant, ExtractedShipping } from '../index';
import { UnifiedListing } from '@marketrank/types';

export interface SerpObservation {
  organicTitles: string[];
  relatedSearches: string[];
  peopleAlsoAsk: string[];
  positionOfTarget?: {
    domain: string;
    position: number;
  };
}

export class GoogleSerpAdapter extends BasePageAdapter {
  getMarketplaceName(): string {
    return 'Google Search';
  }

  detectMarketplace(url: string): boolean {
    return url.includes('google.com/search');
  }

  detectPageType(_url: string): PageType {
    return 'SEARCH_RESULTS';
  }

  extractListing(_document: Document): Partial<UnifiedListing> {
    return {}; // Google SERP doesn't have a single product listing
  }

  extractSearchResults(_document: Document): any[] {
    return []; // Handled via specific SERP extraction methods below
  }

  /**
   * Specifically extracts SERP observation data from a Google search results page.
   * Only captures what is currently visible in the DOM (no bot automation or navigation).
   */
  extractSerpObservation(document: Document, targetDomain?: string): SerpObservation {
    const observation: SerpObservation = {
      organicTitles: [],
      relatedSearches: [],
      peopleAlsoAsk: []
    };

    try {
      // 1. Organic Titles (Standard Google blue links: <h3> tags usually inside <a> tags)
      const titleNodes = document.querySelectorAll('h3');
      titleNodes.forEach(node => {
        const text = node.textContent?.trim();
        // Ignore PAA and sidebar titles which also sometimes use h3
        if (text && text.length > 10 && !text.includes('People also ask')) {
          observation.organicTitles.push(text);
        }
      });

      // 2. Related Searches (Typically at the bottom, class names change often but usually wrapped in a specific layout)
      // They are often links containing the search query in bold, or in a specific list.
      // We look for elements that might represent related searches by looking for standard 'related' sections.
      const relatedNodes = document.querySelectorAll('div[data-abe] a, a.k8X8jd'); 
      relatedNodes.forEach(node => {
        const text = node.textContent?.trim();
        if (text && text.length > 2) {
          observation.relatedSearches.push(text);
        }
      });

      // 3. People Also Ask (Questions dropdowns)
      const paaNodes = document.querySelectorAll('div[jsname="xQjRM"] span, div[data-q] span, div.wQiwMc span');
      paaNodes.forEach(node => {
        const text = node.textContent?.trim();
        if (text && text.endsWith('?')) {
          observation.peopleAlsoAsk.push(text);
        }
      });

      // Remove duplicates
      observation.organicTitles = [...new Set(observation.organicTitles)];
      observation.relatedSearches = [...new Set(observation.relatedSearches)];
      observation.peopleAlsoAsk = [...new Set(observation.peopleAlsoAsk)];

      // 4. Target Domain Position
      if (targetDomain) {
        const searchResults = document.querySelectorAll('#search .g');
        for (let i = 0; i < searchResults.length; i++) {
          const a = searchResults[i].querySelector('a');
          if (a && a.href && a.href.includes(targetDomain)) {
            observation.positionOfTarget = {
              domain: targetDomain,
              position: i + 1 // 1-indexed position
            };
            break;
          }
        }
      }

    } catch (e) {
      console.warn('MarketRank: Failed to extract SERP data', e);
    }

    return observation;
  }

  // ── Unused helpers for SERP ──────────────────────────────────────────────────────────

  extractPrice(_document: Document): ExtractedPrice {
    return { amount: null, currency: null, displayText: null, source: 'LIVE_PAGE' };
  }

  extractReviews(_document: Document): ExtractedReview {
    return { rating: null, reviewCount: null, source: 'LIVE_PAGE' };
  }

  extractVariants(_document: Document): ExtractedVariant[] {
    return [];
  }

  extractShipping(_document: Document): ExtractedShipping {
    return { isFreeShipping: null, estimatedDays: null, displayText: null };
  }
}
