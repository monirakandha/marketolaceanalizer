import { Keyword, RankingSignalCategory } from '@marketrank/types';

export interface KeywordFactorScore {
  name: string;
  score: number;
  maxScore: number;
  description: string;
}

export interface KeywordRelevanceBreakdown {
  totalScore: number; // 0-100
  factors: KeywordFactorScore[];
  formulaExplanation: string;
  disclaimer: string;
}

/**
 * Calculates a transparent 0-100 relevance score for a given keyword.
 * Never claims to be an official marketplace metric.
 * 
 * Weights (Total 100):
 * - Product Relevance (Sources) (20)
 * - Buyer Intent & Specificity (15)
 * - Listing Coverage (Title, Desc, Attributes) (20)
 * - Competitor Frequency (15)
 * - Google Demand / Search Volume (15)
 * - Trend Signal & Marketplace Signal (15)
 */
export function calculateKeywordRelevance(keyword: Keyword): KeywordRelevanceBreakdown {
  const factors: KeywordFactorScore[] = [];
  let totalScore = 0;

  // 1. Product & Semantic Relevance (Based on sources) [Max: 20]
  let relevanceScore = 0;
  if (keyword.sources.includes('Product Master') || keyword.sources.includes('Current Listing')) {
    relevanceScore += 15; // Strong native relevance
  }
  if (keyword.sources.includes('Competitor')) {
    relevanceScore += 5;
  }
  if (keyword.sources.length > 2) {
    relevanceScore += 5; // Multi-source verification
  }
  relevanceScore = Math.min(20, relevanceScore);
  
  factors.push({
    name: 'Product & Semantic Relevance',
    score: relevanceScore,
    maxScore: 20,
    description: 'Measures how closely the keyword relates to your core product data and semantic context across multiple sources.'
  });
  totalScore += relevanceScore;

  // 2. Buyer Intent & Specificity [Max: 15]
  let intentScore = 0;
  if (keyword.types.includes('Buyer Intent') || keyword.types.includes('Transactional')) {
    intentScore += 8;
  }
  if (keyword.types.includes('Long Tail')) {
    intentScore += 7; // Specificity
  } else if (keyword.wordCount > 1) {
    intentScore += 4;
  }
  
  intentScore = Math.min(15, intentScore);
  factors.push({
    name: 'Buyer Intent & Specificity',
    score: intentScore,
    maxScore: 15,
    description: 'Evaluates if the keyword implies a strong desire to purchase and is specific enough to convert well.'
  });
  totalScore += intentScore;

  // 3. Listing Coverage [Max: 20]
  let coverageScore = 0;
  if (keyword.titlePresence) {
    coverageScore += 10;
    // Rule 11: Title Position bonus (if keyword is in first 50 chars)
    if (keyword.titlePosition != null && keyword.titlePosition < 50) {
      coverageScore += 2;
    }
  }
  
  if (keyword.descriptionPresence) {
    coverageScore += 5;
    // Rule 11: Description Frequency bonus
    if (keyword.descriptionFrequency != null && keyword.descriptionFrequency > 2) {
      coverageScore += 2; // repeated relevance
    }
  }
  
  if (keyword.attributePresence) coverageScore += 5;
  
  coverageScore = Math.min(20, coverageScore);

  factors.push({
    name: 'Listing Coverage',
    score: coverageScore,
    maxScore: 20,
    description: 'Rewards keywords that are currently utilized in the product title, description, or attributes. High description frequency and early title position award bonuses.'
  });
  totalScore += coverageScore;

  // 4. Competitor Frequency [Max: 15]
  let compScore = 0;
  const compFreq = keyword.competitorFrequency || 0;
  if (compFreq > 5) compScore = 15;
  else if (compFreq > 2) compScore = 10;
  else if (compFreq > 0) compScore = 5;

  factors.push({
    name: 'Competitor Frequency',
    score: compScore,
    maxScore: 15,
    description: 'Higher scores are awarded to keywords frequently targeted by your direct competitors.'
  });
  totalScore += compScore;

  // 5. Google Demand / Search Volume [Max: 15]
  let demandScore = 0;
  const sv = keyword.googleSearchVolume || 0;
  if (sv > 10000) demandScore = 15;
  else if (sv > 1000) demandScore = 10;
  else if (sv > 100) demandScore = 5;
  else if (sv > 10) demandScore = 2;
  
  factors.push({
    name: 'Google Demand',
    score: demandScore,
    maxScore: 15,
    description: 'Based on actual observed search volumes. Higher demand improves relevance potential.'
  });
  totalScore += demandScore;

  // 6. Trends & Marketplace Suggestions [Max: 15]
  let trendScore = 0;
  if (keyword.trendScore && keyword.trendScore > 50) trendScore += 8; // High trend
  else if (keyword.trendScore && keyword.trendScore > 0) trendScore += 4; // Positive trend
  
  if (keyword.marketplaceSignal && keyword.marketplaceSignal > 0) trendScore += 7;
  else if (keyword.types.includes('Marketplace Specific') || keyword.sources.includes('Marketplace Search')) trendScore += 5;
  
  trendScore = Math.min(15, trendScore);

  factors.push({
    name: 'Trends & Marketplace Suggestions',
    score: trendScore,
    maxScore: 15,
    description: 'Accounts for rising seasonal trends and presence in marketplace autocomplete or suggestion engines.'
  });
  totalScore += trendScore;

  return {
    totalScore,
    factors,
    formulaExplanation: 'The Keyword Relevance Score is a 100-point metric weighted across six factors: Product Relevance (20%), Listing Coverage (20%), Buyer Intent & Specificity (15%), Competitor Frequency (15%), Google Search Demand (15%), and Market Trends (15%).',
    disclaimer: 'DISCLAIMER: This is a proprietary MarketRank SEO metric. It is an independent estimate based on heuristics and data aggregation. It is NEVER an official metric provided by Amazon, eBay, Walmart, or any other marketplace.'
  };
}

export interface MarketplaceSignalBreakdown {
  score: number; // 0-100
  label: string; // 'CALCULATED MARKETPLACE SIGNAL'
  factors: {
    competitorFrequency: number;
    searchResultObservation: boolean;
    marketplaceSuggestion: boolean;
  };
}

/**
 * Calculates a dedicated Marketplace Signal score from 0-100.
 * This is explicitly NOT marketplace search volume.
 */
export function calculateMarketplaceSignal(keyword: Keyword, searchResultFrequency: number = 0, attributeFrequency: number = 0): MarketplaceSignalBreakdown {
  let score = 0;

  // 1. Competitor Title & Frequency (up to 30 points)
  if (keyword.competitorFrequency && keyword.competitorFrequency > 5) score += 30;
  else if (keyword.competitorFrequency && keyword.competitorFrequency > 2) score += 20;
  else if (keyword.competitorFrequency && keyword.competitorFrequency > 0) score += 10;

  // 2. Search-result frequency (up to 30 points)
  if (searchResultFrequency > 10) score += 30;
  else if (searchResultFrequency > 5) score += 20;
  else if (searchResultFrequency > 0) score += 10;

  // 3. Attribute Frequency / Query Relevance (up to 20 points)
  if (attributeFrequency > 3) score += 20;
  else if (attributeFrequency > 0) score += 10;

  // 4. Observations / Suggestions (up to 20 points)
  const isMarketplaceSuggestion = keyword.sources.includes('Marketplace Search') || keyword.types.includes('Marketplace Specific');
  const isSearchResultObservation = keyword.sources.includes('Competitor');
  
  if (isMarketplaceSuggestion) score += 10;
  if (isSearchResultObservation) score += 10;

  return {
    score: Math.min(100, score),
    label: 'CALCULATED MARKETPLACE SIGNAL',
    factors: {
      competitorFrequency: keyword.competitorFrequency || 0,
      searchResultObservation: isSearchResultObservation,
      marketplaceSuggestion: isMarketplaceSuggestion
    }
  };
}

export interface RankingSignalClassification {
  category: RankingSignalCategory;
  explanation: string;
}

/**
 * Classifies a keyword into one of the strict Ranking Signal Categories (Rule 12).
 * Never claims a keyword "makes an item rank".
 */
export function classifyRankingSignal(keyword: Keyword): RankingSignalClassification {
  // 1. Observed Ranking Keywords
  if (keyword.observedRanks && keyword.observedRanks.length > 0) {
    return {
      category: 'Observed Ranking Keywords',
      explanation: `Verified ranking: The product was actively observed ranking for this query at position ${keyword.observedRanks[0].position}.`
    };
  }

  const coverage = keyword.titlePresence || keyword.attributePresence;
  const inTitle = keyword.titlePresence;
  const isDirectlyRelevant = keyword.sources.includes('Product Master') || keyword.sources.includes('Current Listing');
  const hasStrongIntent = keyword.types.includes('Buyer Intent') || keyword.types.includes('Transactional');
  const isMarketplaceSuggestion = keyword.sources.includes('Marketplace Search') || keyword.types.includes('Marketplace Specific');
  const hasCompetitorOverlap = keyword.competitorFrequency && keyword.competitorFrequency > 2;

  // 2. High-Likelihood Ranking Terms
  if (inTitle && (isDirectlyRelevant || isMarketplaceSuggestion || hasCompetitorOverlap)) {
    let reason = "It is prominently featured in the Title ";
    if (isDirectlyRelevant) reason += "and matches core product data.";
    else if (isMarketplaceSuggestion) reason += "and is heavily suggested by marketplace search engines.";
    else if (hasCompetitorOverlap) reason += "and overlaps strongly with top competitors.";
    
    return {
      category: 'High-Likelihood Ranking Terms',
      explanation: `Highly likely to contribute to ranking because: ${reason}`
    };
  }

  // 3. Medium-Likelihood Ranking Terms
  if (coverage || (hasStrongIntent && keyword.descriptionPresence)) {
    let reason = "";
    if (keyword.attributePresence) reason = "It is explicitly mapped to structured product attributes/item specifics.";
    else if (hasStrongIntent && keyword.descriptionPresence) reason = "It carries strong buyer intent and appears in the description.";
    else reason = "It is present in core metadata.";

    return {
      category: 'Medium-Likelihood Ranking Terms',
      explanation: `Moderately likely to contribute to ranking because: ${reason}`
    };
  }

  // 4. Supporting Terms
  if (isDirectlyRelevant || hasStrongIntent || keyword.types.includes('Semantic') || keyword.types.includes('Feature')) {
    return {
      category: 'Supporting Terms',
      explanation: "Provides semantic relevance and descriptive context, but lacks exact title/attribute coverage."
    };
  }

  // 5. Weak/Incidental Terms
  return {
    category: 'Weak/Incidental Terms',
    explanation: "Incidental text matching with no strong observed ranking signals or metadata placement."
  };
}

export interface KeywordOpportunityConfig {
  relevanceWeight: number; // e.g. 0.30
  demandProxyWeight: number; // e.g. 0.20
  competitionInverseWeight: number; // e.g. 0.15
  buyerIntentWeight: number; // e.g. 0.15
  competitorGapWeight: number; // e.g. 0.10
  trendWeight: number; // e.g. 0.10
}

export interface KeywordOpportunityBreakdown {
  totalScore: number; // 0-100
  factors: KeywordFactorScore[];
  formulaExplanation: string;
  disclaimer: string;
}

const DEFAULT_OPPORTUNITY_CONFIG: KeywordOpportunityConfig = {
  relevanceWeight: 0.30,
  demandProxyWeight: 0.20,
  competitionInverseWeight: 0.15,
  buyerIntentWeight: 0.15,
  competitorGapWeight: 0.10,
  trendWeight: 0.10
};

/**
 * Calculates a proprietary Opportunity Score (0-100) based on Rule 17.
 * Focuses on keywords that are highly relevant, high demand, low competition, 
 * and where the current listing has a coverage gap compared to competitors.
 */
export function calculateKeywordOpportunity(
  keyword: Keyword, 
  config: KeywordOpportunityConfig = DEFAULT_OPPORTUNITY_CONFIG
): KeywordOpportunityBreakdown {
  let totalScore = 0;
  const factors: KeywordFactorScore[] = [];

  // 1. Relevance Proxy (30%)
  const relevance = keyword.relevanceScore || 0; 
  const relevanceContrib = relevance * config.relevanceWeight;
  totalScore += relevanceContrib;
  factors.push({
    name: 'Relevance',
    score: Math.round(relevanceContrib),
    maxScore: Math.round(100 * config.relevanceWeight),
    description: `Scaled contribution from the keyword's base relevance score.`
  });

  // 2. Demand Proxy (20%)
  // Based on googleSearchVolume or marketplaceSignal
  let demandRaw = 0;
  if (keyword.googleSearchVolume) {
    if (keyword.googleSearchVolume > 10000) demandRaw = 100;
    else if (keyword.googleSearchVolume > 1000) demandRaw = 80;
    else if (keyword.googleSearchVolume > 100) demandRaw = 50;
    else if (keyword.googleSearchVolume > 10) demandRaw = 20;
  } else if (keyword.marketplaceSignal) {
    demandRaw = keyword.marketplaceSignal;
  } else if (keyword.sources.includes('Marketplace Search')) {
    demandRaw = 60; // Autocomplete presence indicates some demand
  }

  const demandContrib = demandRaw * config.demandProxyWeight;
  totalScore += demandContrib;
  factors.push({
    name: 'Demand Proxy',
    score: Math.round(demandContrib),
    maxScore: Math.round(100 * config.demandProxyWeight),
    description: `Estimated demand based on search volume, marketplace signal, or autocomplete presence.`
  });

  // 3. Competition Inverse (15%)
  // We want LOW competition to be a HIGH opportunity
  let competitionInverseRaw = 100;
  if (keyword.competitionScore) {
    competitionInverseRaw = 100 - keyword.competitionScore; 
  } else if (keyword.googleCompetition) {
    competitionInverseRaw = 100 - (keyword.googleCompetition * 100); // google is usually 0.0 - 1.0
  } else {
    // If unknown, assume medium-high competition to be safe
    competitionInverseRaw = 50;
  }

  const compContrib = Math.max(0, competitionInverseRaw) * config.competitionInverseWeight;
  totalScore += compContrib;
  factors.push({
    name: 'Competition Inverse',
    score: Math.round(compContrib),
    maxScore: Math.round(100 * config.competitionInverseWeight),
    description: `Lower competition yields a higher score (easier to rank).`
  });

  // 4. Buyer Intent & Specificity (15%)
  let intentRaw = 0;
  if (keyword.types.includes('Buyer Intent') || keyword.types.includes('Transactional')) intentRaw += 60;
  if (keyword.types.includes('Long Tail')) intentRaw += 40;
  else if (keyword.wordCount > 2) intentRaw += 20;
  
  intentRaw = Math.min(100, intentRaw);
  const intentContrib = intentRaw * config.buyerIntentWeight;
  totalScore += intentContrib;
  factors.push({
    name: 'Buyer Intent',
    score: Math.round(intentContrib),
    maxScore: Math.round(100 * config.buyerIntentWeight),
    description: `Measures proximity to conversion (transactional/commercial terms and specificity).`
  });

  // 5. Competitor Gap (10%)
  // An opportunity exists if competitors use it, but WE DO NOT use it in the title or attributes.
  let gapRaw = 0;
  const inOurListing = keyword.titlePresence || keyword.attributePresence;
  const competitorsUseIt = (keyword.competitorFrequency || 0) > 0 || keyword.sources.includes('Competitor');
  
  if (competitorsUseIt && !inOurListing) gapRaw = 100; // HUGE Opportunity
  else if (!competitorsUseIt && !inOurListing) gapRaw = 50; // Undiscovered Opportunity
  else if (competitorsUseIt && inOurListing) gapRaw = 20; // Already matching competitors, smaller gap
  else gapRaw = 0;

  const gapContrib = gapRaw * config.competitorGapWeight;
  totalScore += gapContrib;
  factors.push({
    name: 'Competitor Gap',
    score: Math.round(gapContrib),
    maxScore: Math.round(100 * config.competitorGapWeight),
    description: `High score means competitors are targeting this term but your listing is missing it.`
  });

  // 6. Trend Signal (10%)
  let trendRaw = keyword.trendScore || 0;
  if (keyword.types.includes('Trend') || keyword.types.includes('Seasonal')) {
    trendRaw = Math.max(trendRaw, 80);
  }
  const trendContrib = trendRaw * config.trendWeight;
  totalScore += trendContrib;
  factors.push({
    name: 'Trend Signal',
    score: Math.round(trendContrib),
    maxScore: Math.round(100 * config.trendWeight),
    description: `Boosts score for keywords currently trending or in season.`
  });

  return {
    totalScore: Math.round(totalScore),
    factors,
    formulaExplanation: `Opportunity Score is calculated as: ${(config.relevanceWeight * 100)}% Relevance + ${(config.demandProxyWeight * 100)}% Demand Proxy + ${(config.competitionInverseWeight * 100)}% Competition Inverse + ${(config.buyerIntentWeight * 100)}% Buyer Intent + ${(config.competitorGapWeight * 100)}% Competitor Gap + ${(config.trendWeight * 100)}% Trend.`,
    disclaimer: 'DISCLAIMER: This Opportunity Score is a proprietary MarketRank SEO heuristic designed to highlight keyword gaps. It is NEVER an official metric provided by any marketplace.'
  };
}
