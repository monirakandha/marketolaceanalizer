import { UnifiedListing, Keyword } from '@marketrank/types';
import { calculateSeoScore } from './index';

export interface CompetitorComparisonMetrics {
  baseProduct: UnifiedListing;
  competitor: UnifiedListing;
  
  // Basic Info
  isSponsored: boolean;
  priceDifference: number; // positive means competitor is more expensive
  
  // Keyword Metrics
  keywordCount: number;
  primaryKeywords: string[];
  sharedKeywords: string[];
  missingKeywords: string[]; // Keywords in competitor but not in base
  uniqueKeywords: string[]; // Keywords in base but not in competitor
  
  // SEO Metrics
  seoScore: number;
  titleLength: number;
}

export function generateCompetitorComparison(
  baseProduct: UnifiedListing, 
  competitor: UnifiedListing,
  baseKeywords: Keyword[],
  competitorKeywords: Keyword[]
): CompetitorComparisonMetrics {
  const baseKeywordStrs = new Set(baseKeywords.map(k => k.normalizedKeyword));
  const compKeywordStrs = new Set(competitorKeywords.map(k => k.normalizedKeyword));

  const shared: string[] = [];
  const missing: string[] = [];
  const unique: string[] = [];

  // Find shared and missing
  compKeywordStrs.forEach(kw => {
    if (baseKeywordStrs.has(kw)) {
      shared.push(kw);
    } else {
      missing.push(kw);
    }
  });

  // Find unique
  baseKeywordStrs.forEach(kw => {
    if (!compKeywordStrs.has(kw)) {
      unique.push(kw);
    }
  });

  // Identify Primary Keywords for competitor (e.g. highest relevance or highest frequency)
  // For simplicity, just grab the top 5 long-tail or high-word-count
  const primaryKeywords = competitorKeywords
    .filter(k => k.types.includes('Long Tail') || k.wordCount > 1)
    .sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0))
    .slice(0, 5)
    .map(k => k.keyword);

  // Calculate SEO score
  // For the sake of the engine, we calculate the raw heuristics score for the competitor
  const seoAudit = calculateSeoScore(competitor);

  const priceDiff = (competitor.price || 0) - (baseProduct.price || 0);

  return {
    baseProduct,
    competitor,
    isSponsored: !!competitor.sponsoredStatus,
    priceDifference: priceDiff,
    keywordCount: competitorKeywords.length,
    primaryKeywords,
    sharedKeywords: shared.slice(0, 10), // Limit to top 10 for display
    missingKeywords: missing.slice(0, 10),
    uniqueKeywords: unique.slice(0, 10),
    seoScore: seoAudit.total,
    titleLength: competitor.title.length
  };
}
