import { UnifiedListing, Keyword, ReverseAnalysisResult, ObservedRank } from '@marketrank/types';
import { generateRelatedKeywords } from './keyword-generator';

export interface ReverseAnalysisOptions {
  target: UnifiedListing;
  competitors?: UnifiedListing[];
  existingHistory?: ObservedRank[];
}

/**
 * Executes a Reverse Listing Analysis pipeline (Rule 56).
 * Dismantles a product listing to extract terms, seeds, and competitor gaps.
 */
export async function analyzeReverseListing(options: ReverseAnalysisOptions): Promise<ReverseAnalysisResult> {
  const { target, competitors = [] } = options;

  // 1. Generate underlying keywords for the target listing
  const targetKeywords = await generateRelatedKeywords({
    listing: target,
    // explicitly disabling external providers for this localized breakdown
    enableAi: false 
  });

  const seedQueries: Keyword[] = [];
  const relevanceTerms: Keyword[] = [];

  // Group into Seeds vs Relevance
  targetKeywords.forEach(kw => {
    if (kw.types.includes('Primary') || kw.types.includes('Short Tail')) {
      seedQueries.push(kw);
    } else {
      relevanceTerms.push(kw);
    }
  });

  // 2. Keyword Gap Analysis
  const keywordGaps: Keyword[] = [];
  
  if (competitors.length > 0) {
    const competitorKeywords = await generateRelatedKeywords({
      competitorListings: competitors,
      enableAi: false
    });

    const targetWordsSet = new Set(targetKeywords.map(k => k.normalizedKeyword));

    competitorKeywords.forEach(compKw => {
      // If the competitor strongly uses it, but target doesn't have it
      if (!targetWordsSet.has(compKw.normalizedKeyword)) {
        // Tag it as a gap
        if (!compKw.types.includes('Competitor')) {
          compKw.types.push('Competitor');
        }
        keywordGaps.push(compKw);
      }
    });
  }

  // Sort gaps by competitor frequency (highest first)
  keywordGaps.sort((a, b) => (b.competitorFrequency || 0) - (a.competitorFrequency || 0));

  return {
    seedQueries,
    relevanceTerms,
    keywordGaps,
    rankHistory: options.existingHistory || [] // Rule 13: Allow multiple query observations to build a local rank history
  };
}

/**
 * Standardized method to record an empirical rank observation.
 * This directly supports the data trust rules (Rule 11/55/56).
 */
export function recordSearchObservation(result: ReverseAnalysisResult, observation: ObservedRank): ReverseAnalysisResult {
  // Immutable update to rank history
  const updatedHistory = [...(result.rankHistory || []), observation];
  
  return {
    ...result,
    rankHistory: updatedHistory
  };
}
