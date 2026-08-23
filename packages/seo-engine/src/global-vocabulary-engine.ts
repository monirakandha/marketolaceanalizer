/**
 * GlobalVocabularyEngine — Rule 63
 *
 * Analyzes canonical products listed across multiple marketplaces to extract:
 *   - Universal product terms (appear in 80%+ of marketplaces)
 *   - Marketplace-specific terms (dominant in one marketplace)
 *   - Missing cross-market terms (present in some, absent in others)
 *
 * CONSTRAINTS:
 *   - Does NOT assume identical keyword behavior across marketplaces.
 *   - All data is deterministic (no AI inference).
 *   - Source: listing text only (title, description, bullets, attributes, tags).
 *   - Fully local — no external API required.
 */

import { UnifiedListing } from '@marketrank/types';
import { tokenize, filterStopwords } from './keyword-engine';

// ─── Supported Marketplaces ────────────────────────────────────────────────

export type SupportedMarketplace =
  | 'amazon'
  | 'ebay'
  | 'walmart'
  | 'etsy'
  | 'aliexpress'
  | 'alibaba';

export const SUPPORTED_MARKETPLACES: SupportedMarketplace[] = [
  'amazon', 'ebay', 'walmart', 'etsy', 'aliexpress', 'alibaba',
];

// ─── Term Placement ────────────────────────────────────────────────────────

export type TermPlacement = 'TITLE' | 'BULLETS' | 'DESCRIPTION' | 'ATTRIBUTES' | 'TAGS' | 'MIXED';

// ─── Core Types ────────────────────────────────────────────────────────────

/** A single term found in a marketplace's listings */
export interface VocabularyTerm {
  term: string;
  /** Fraction of listings in this marketplace that use this term (0–1) */
  frequency: number;
  /** Number of listings it appears in */
  listingCount: number;
  /** Primary placement zone where it appears most */
  primaryPlacement: TermPlacement;
  /** All placements where found */
  placements: TermPlacement[];
  /** Word count of the term */
  wordCount: number;
}

/** Vocabulary map for a single marketplace */
export interface MarketplaceVocabulary {
  marketplace: SupportedMarketplace;
  /** Display label e.g. "Amazon US" */
  label: string;
  totalListings: number;
  terms: VocabularyTerm[];
  /** Top-N terms by frequency */
  topTerms: VocabularyTerm[];
}

/** Term present in some marketplaces but missing in others */
export interface CrossMarketGap {
  term: string;
  presentIn: SupportedMarketplace[];
  absentIn: SupportedMarketplace[];
  /** Max frequency among marketplaces that have it */
  maxFrequency: number;
  /**
   * Opportunity score (0–100):
   * high = term is frequent in many markets but missing in others.
   */
  opportunityScore: number;
}

/** Full vocabulary analysis for a canonical product */
export interface GlobalVocabularyAnalysis {
  canonicalProductId?: string;
  analyzedAt: string;
  totalListingsAnalyzed: number;
  marketplacesAnalyzed: SupportedMarketplace[];
  /** Terms appearing in ≥80% of included marketplaces */
  universalTerms: VocabularyTerm[];
  /** Per-marketplace breakdowns */
  marketplaceVocabulary: Partial<Record<SupportedMarketplace, MarketplaceVocabulary>>;
  /** Terms strong in some marketplaces but missing in others */
  missingCrossMarketTerms: CrossMarketGap[];
  /** Source badge to display in UI (Rule 12) */
  dataSource: 'LOCAL ANALYSIS' | 'CALCULATED';
}

// ─── Marketplace Labels ────────────────────────────────────────────────────

const MARKETPLACE_LABELS: Record<SupportedMarketplace, string> = {
  amazon:     'Amazon',
  ebay:       'eBay',
  walmart:    'Walmart',
  etsy:       'Etsy',
  aliexpress: 'AliExpress',
  alibaba:    'Alibaba B2B',
};

// ─── Stop-word additions that are too generic to be vocabulary signals ─────

const EXTRA_STOP_WORDS = new Set([
  'item', 'product', 'piece', 'lot', 'set', 'pack', 'unit', 'type',
  'size', 'color', 'style', 'model', 'brand', 'new', 'free', 'fast',
  'best', 'great', 'good', 'high', 'top', 'quality', 'sale', 'buy',
  'price', 'cheap', 'deal', 'offer', 'shipping', 'delivery',
]);

// ─── Internal helpers ──────────────────────────────────────────────────────

/**
 * Extract raw text fragments from a listing with placement tagging.
 */
function extractFragments(listing: UnifiedListing): {
  text: string;
  placement: TermPlacement;
}[] {
  const frags: { text: string; placement: TermPlacement }[] = [];

  if (listing.title)       frags.push({ text: listing.title, placement: 'TITLE' });
  if (listing.description) frags.push({ text: listing.description, placement: 'DESCRIPTION' });

  if (listing.bulletPoints) {
    listing.bulletPoints.forEach(b => frags.push({ text: b, placement: 'BULLETS' }));
  }

  if (listing.tags) {
    listing.tags.forEach(t => frags.push({ text: t, placement: 'TAGS' }));
  }

  if (listing.attributes) {
    Object.entries(listing.attributes).forEach(([, v]: [string, unknown]) => {
      frags.push({ text: String(v), placement: 'ATTRIBUTES' });
    });
  }

  return frags;
}

/**
 * Extract 1-gram and 2-gram terms from text (no AI).
 */
function extractTerms(text: string): string[] {
  const tokens = filterStopwords(tokenize(text));
  const filtered = tokens.filter(t => t.length >= 3 && !EXTRA_STOP_WORDS.has(t));

  // 1-grams
  const terms = [...filtered];

  // 2-grams
  for (let i = 0; i < filtered.length - 1; i++) {
    terms.push(`${filtered[i]} ${filtered[i + 1]}`);
  }

  return terms;
}

/**
 * Build vocabulary for a set of listings in one marketplace.
 */
function buildMarketplaceVocabulary(
  marketplace: SupportedMarketplace,
  listings: UnifiedListing[],
  topN = 50,
): MarketplaceVocabulary {
  // term → { listings seen in, placements }
  const termData = new Map<string, { listingIds: Set<string>; placements: Map<TermPlacement, number> }>();

  listings.forEach((listing, li) => {
    const listingId = listing.id || `idx-${li}`;
    const frags = extractFragments(listing);
    const seenInListing = new Set<string>();

    frags.forEach(({ text, placement }) => {
      const terms = extractTerms(text);
      terms.forEach(term => {
        if (!termData.has(term)) {
          termData.set(term, { listingIds: new Set(), placements: new Map() });
        }
        const td = termData.get(term)!;
        td.listingIds.add(listingId);
        if (!seenInListing.has(term)) {
          // Only count placement once per listing to avoid TITLE skew
          seenInListing.add(term);
        }
        td.placements.set(placement, (td.placements.get(placement) ?? 0) + 1);
      });
    });
  });

  const total = listings.length || 1;

  // Convert to VocabularyTerm[]
  const vocabTerms: VocabularyTerm[] = [];

  termData.forEach((td, term) => {
    const listingCount = td.listingIds.size;
    const frequency = listingCount / total;

    // Determine placements
    const placementEntries = Array.from(td.placements.entries())
      .sort((a, b) => b[1] - a[1]);
    const placements = placementEntries.map(e => e[0]);
    const primaryPlacement: TermPlacement =
      placementEntries.length === 1 ? placementEntries[0][0]
      : placementEntries.length > 1 ? 'MIXED'
      : 'DESCRIPTION';

    vocabTerms.push({
      term,
      frequency,
      listingCount,
      primaryPlacement,
      placements,
      wordCount: term.split(' ').length,
    });
  });

  // Sort by frequency desc, then listingCount desc
  vocabTerms.sort((a, b) => b.frequency - a.frequency || b.listingCount - a.listingCount);

  return {
    marketplace,
    label: MARKETPLACE_LABELS[marketplace],
    totalListings: listings.length,
    terms: vocabTerms,
    topTerms: vocabTerms.slice(0, topN),
  };
}

// ─── GlobalVocabularyEngine ────────────────────────────────────────────────

export class GlobalVocabularyEngine {
  /**
   * Analyzes listings for a canonical product across multiple marketplaces.
   *
   * @param listingsByMarketplace  Record mapping marketplace → its listings.
   * @param canonicalProductId     Optional identifier for the canonical product.
   * @param universalThreshold     Fraction of marketplaces a term must appear in to be "universal" (default 0.8).
   * @param topN                   Top N terms to keep per marketplace (default 50).
   */
  analyze(
    listingsByMarketplace: Partial<Record<SupportedMarketplace, UnifiedListing[]>>,
    canonicalProductId?: string,
    universalThreshold = 0.8,
    topN = 50,
  ): GlobalVocabularyAnalysis {
    const marketplacesAnalyzed = (Object.keys(listingsByMarketplace) as SupportedMarketplace[])
      .filter(mp => (listingsByMarketplace[mp]?.length ?? 0) > 0);

    const totalListingsAnalyzed = marketplacesAnalyzed.reduce(
      (sum, mp) => sum + (listingsByMarketplace[mp]?.length ?? 0), 0
    );

    // Build per-marketplace vocabulary
    const marketplaceVocabulary: Partial<Record<SupportedMarketplace, MarketplaceVocabulary>> = {};
    marketplacesAnalyzed.forEach(mp => {
      marketplaceVocabulary[mp] = buildMarketplaceVocabulary(
        mp,
        listingsByMarketplace[mp]!,
        topN,
      );
    });

    // ── Universal terms ───────────────────────────────────────────────────
    // A term is universal if it appears with frequency > 0 in ≥ threshold of marketplaces.
    const termToMarketplaces = new Map<string, SupportedMarketplace[]>();

    marketplacesAnalyzed.forEach(mp => {
      marketplaceVocabulary[mp]!.terms.forEach(vt => {
        if (vt.frequency > 0) {
          if (!termToMarketplaces.has(vt.term)) termToMarketplaces.set(vt.term, []);
          termToMarketplaces.get(vt.term)!.push(mp);
        }
      });
    });

    const requiredCount = Math.ceil(marketplacesAnalyzed.length * universalThreshold);
    const universalTerms: VocabularyTerm[] = [];

    termToMarketplaces.forEach((mps, term) => {
      if (mps.length >= requiredCount) {
        // Aggregate stats across all marketplaces
        let totalFreq = 0;
        let totalListingCount = 0;
        const allPlacements = new Set<TermPlacement>();

        mps.forEach(mp => {
          const vt = marketplaceVocabulary[mp]!.terms.find(t => t.term === term);
          if (vt) {
            totalFreq += vt.frequency;
            totalListingCount += vt.listingCount;
            vt.placements.forEach(p => allPlacements.add(p));
          }
        });

        const avgFreq = totalFreq / mps.length;
        const placementsArr = Array.from(allPlacements);

        universalTerms.push({
          term,
          frequency: avgFreq,
          listingCount: totalListingCount,
          primaryPlacement: placementsArr.length === 1 ? placementsArr[0] : 'MIXED',
          placements: placementsArr,
          wordCount: term.split(' ').length,
        });
      }
    });

    universalTerms.sort((a, b) => b.frequency - a.frequency);

    // ── Missing cross-market terms ────────────────────────────────────────
    // Terms that appear in some marketplaces but not others.
    const missingCrossMarketTerms: CrossMarketGap[] = [];

    termToMarketplaces.forEach((presentIn, term) => {
      const absentIn = marketplacesAnalyzed.filter(mp => !presentIn.includes(mp));

      if (presentIn.length > 0 && absentIn.length > 0) {
        // Only report if the term is reasonably frequent in the marketplaces that have it
        const maxFrequency = Math.max(
          ...presentIn.map(mp =>
            marketplaceVocabulary[mp]!.terms.find(t => t.term === term)?.frequency ?? 0
          )
        );

        if (maxFrequency < 0.15) return; // Skip rare terms

        // Opportunity score: higher when many absent + high frequency in present markets
        const opportunityScore = Math.round(
          (absentIn.length / marketplacesAnalyzed.length) * maxFrequency * 100
        );

        if (opportunityScore < 5) return; // Skip trivial gaps

        missingCrossMarketTerms.push({
          term,
          presentIn,
          absentIn,
          maxFrequency,
          opportunityScore,
        });
      }
    });

    missingCrossMarketTerms.sort((a, b) => b.opportunityScore - a.opportunityScore);

    return {
      canonicalProductId,
      analyzedAt: new Date().toISOString(),
      totalListingsAnalyzed,
      marketplacesAnalyzed,
      universalTerms: universalTerms.slice(0, topN),
      marketplaceVocabulary,
      missingCrossMarketTerms: missingCrossMarketTerms.slice(0, topN),
      dataSource: 'LOCAL ANALYSIS',
    };
  }
}

export const globalVocabularyEngine = new GlobalVocabularyEngine();
