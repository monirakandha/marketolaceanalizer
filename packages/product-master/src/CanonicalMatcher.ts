import { UnifiedListing } from '@marketrank/types';
import { ProductMasterRecord, CanonicalProduct } from './ProductMaster';

export class CanonicalMatcher {
  /**
   * Calculates a confidence score (0 to 1) that a listing matches a ProductMaster record.
   * Uses strong identifiers first, then falls back to heuristic similarities.
   */
  public calculateMatchConfidence(listing: Partial<UnifiedListing>, master: ProductMasterRecord): { score: number, method: CanonicalProduct['listings'][0]['matchMethod'] } {
    // 1. Strong Identifiers (Highest Confidence)
    if (listing.identifiers) {
      if (master.gtin && listing.identifiers.gtin === master.gtin) return { score: 1.0, method: 'IDENTIFIER' };
      if (master.upc && listing.identifiers.upc === master.upc) return { score: 1.0, method: 'IDENTIFIER' };
      if (master.ean && listing.identifiers.ean === master.ean) return { score: 1.0, method: 'IDENTIFIER' };
      if (master.mpn && listing.identifiers.mpn === master.mpn) return { score: 0.95, method: 'IDENTIFIER' };
    }
    
    // 2. SKU Match (Very High Confidence)
    if (listing.sku && listing.sku.toLowerCase() === master.sku.toLowerCase()) {
      return { score: 0.9, method: 'SKU' };
    }

    // 3. Heuristic Similarity (Medium to Low Confidence)
    let heuristicScore = 0.0;
    
    // Brand check
    const listingBrand = listing.brand?.toLowerCase() || '';
    const masterBrand = master.brand?.toLowerCase() || '';
    if (listingBrand && masterBrand && listingBrand === masterBrand) {
      heuristicScore += 0.3;
    }

    // Title similarity check (naive word overlap)
    const listingWords = new Set((listing.title || '').toLowerCase().split(/\W+/).filter((w: string) => w.length > 2));
    const masterWords = new Set((master.name || '').toLowerCase().split(/\W+/).filter((w: string) => w.length > 2));
    
    if (listingWords.size > 0 && masterWords.size > 0) {
      const intersection = new Set([...listingWords].filter((x: string) => masterWords.has(x)));
      const overlap = intersection.size / Math.max(listingWords.size, masterWords.size);
      heuristicScore += overlap * 0.5; // Up to 0.5 points for title match
    }
    
    // If we have a reasonable heuristic match, return it
    if (heuristicScore > 0.4) {
      return { score: Math.min(heuristicScore, 0.8), method: 'AI_HEURISTIC' };
    }

    return { score: 0.0, method: 'AI_HEURISTIC' };
  }

  /**
   * Attempts to match a listing to an existing pool of Product Masters.
   * Returns the best match if it exceeds the minimum confidence threshold.
   */
  public findBestMatch(
    listing: Partial<UnifiedListing>,
    masters: ProductMasterRecord[],
    minConfidence: number = 0.8
  ): { master: ProductMasterRecord; score: number; method: CanonicalProduct['listings'][0]['matchMethod'] } | null {
    let bestMatch = null;
    let highestScore = 0;
    let bestMethod: CanonicalProduct['listings'][0]['matchMethod'] = 'AI_HEURISTIC';

    for (const master of masters) {
      const { score, method } = this.calculateMatchConfidence(listing, master);
      if (score > highestScore && score >= minConfidence) {
        highestScore = score;
        bestMatch = master;
        bestMethod = method;
      }
    }

    if (bestMatch) {
      return { master: bestMatch, score: highestScore, method: bestMethod };
    }

    return null;
  }
}
