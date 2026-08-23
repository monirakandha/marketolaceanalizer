import { Keyword, KeywordGapAnalysisResult, KeywordGapCategory, DiscoveredCompetitor, UnifiedListing } from '@marketrank/types';

export interface GapRecommendation {
  keyword: string;
  category: KeywordGapCategory;
  priority: 'HIGH PRIORITY' | 'MEDIUM PRIORITY' | 'LOW PRIORITY';
  reason: string;
  suggestedPlacement: string;
}

export class KeywordGapEngine {
  /**
   * Compares an aggregated list of Keywords (derived from Target + Competitors)
   * and buckets them into 9 distinct gap categories.
   */
  public analyzeGaps(
    targetListing: UnifiedListing,
    competitors: DiscoveredCompetitor[],
    aggregatedKeywords: Keyword[]
  ): KeywordGapAnalysisResult {
    
    const categories: Record<KeywordGapCategory, Keyword[]> = {
      'HIGH VALUE MISSING': [],
      'WEAKLY COVERED': [],
      'SHARED': [],
      'TARGET UNIQUE': [],
      'COMPETITOR UNIQUE': [],
      'SEMANTIC GAPS': [],
      'ATTRIBUTE GAPS': [],
      'BUYER-INTENT GAPS': [],
      'LONG-TAIL OPPORTUNITIES': []
    };

    for (const kw of aggregatedKeywords) {
      const isTargetPresent = kw.titlePresence || kw.descriptionPresence || kw.attributePresence;
      const compFreq = kw.competitorFrequency || 0; // between 0 and 1
      const isCompPresent = compFreq > 0;
      
      const isHighValue = (kw.relevanceScore || 0) > 60 || compFreq > 0.5 || (kw.marketplaceSignal || 0) > 60;
      
      // 1. Target Unique
      if (isTargetPresent && !isCompPresent) {
        categories['TARGET UNIQUE'].push(kw);
      }
      
      // 2. Competitor Unique
      if (!isTargetPresent && isCompPresent && compFreq < 0.4) { // Unique to a few competitors
        categories['COMPETITOR UNIQUE'].push(kw);
      }

      // 3. Shared
      if (isTargetPresent && compFreq >= 0.3) {
        categories['SHARED'].push(kw);
      }

      // 4. High Value Missing
      if (!isTargetPresent && isCompPresent && isHighValue) {
        categories['HIGH VALUE MISSING'].push(kw);
      }

      // 5. Weakly Covered
      if (isTargetPresent && !kw.titlePresence && !kw.attributePresence && kw.descriptionPresence && isHighValue) {
        // High value, but only dumped in description
        categories['WEAKLY COVERED'].push(kw);
      }

      // 6. Semantic Gaps
      if (!isTargetPresent && kw.types.includes('Semantic')) {
        categories['SEMANTIC GAPS'].push(kw);
      }

      // 7. Attribute Gaps
      if (!isTargetPresent && kw.types.includes('Attribute')) {
        categories['ATTRIBUTE GAPS'].push(kw);
      }

      // 8. Buyer-Intent Gaps
      if (!isTargetPresent && (kw.types.includes('Buyer Intent') || kw.types.includes('Commercial') || kw.types.includes('Transactional'))) {
        categories['BUYER-INTENT GAPS'].push(kw);
      }

      // 9. Long-Tail Opportunities
      if (!isTargetPresent && kw.wordCount >= 3) {
        categories['LONG-TAIL OPPORTUNITIES'].push(kw);
      }
    }

    // Sort each bucket based on the 8 ranking factors
    for (const category of Object.keys(categories) as KeywordGapCategory[]) {
      categories[category] = this.rankKeywords(categories[category]);
      
      // Deduplicate within the bucket (a keyword might technically fit multiple criteria, but within a bucket it should be unique)
      const seen = new Set<string>();
      categories[category] = categories[category].filter(kw => {
        if (seen.has(kw.keyword)) return false;
        seen.add(kw.keyword);
        return true;
      });
    }

    return {
      targetId: String(targetListing.id || targetListing.url || 'unknown'),
      competitorIds: competitors.map(c => String(c.listing.id || c.listing.url || 'unknown')),
      categories,
      analyzedAt: new Date().toISOString()
    };
  }

  /**
   * Ranks keywords by: relevance, competitor frequency, Google demand, marketplace signal, buyer intent, specificity, listing coverage, trend.
   */
  private rankKeywords(keywords: Keyword[]): Keyword[] {
    return keywords.sort((a, b) => {
      const scoreA = this.calculateMultiFactorRank(a);
      const scoreB = this.calculateMultiFactorRank(b);
      return scoreB - scoreA;
    });
  }

  private calculateMultiFactorRank(kw: Keyword): number {
    let score = 0;

    // 1. Relevance (0-100) -> wt 1.5
    score += (kw.relevanceScore || 0) * 1.5;

    // 2. Competitor Frequency (0-1) -> wt 100
    score += (kw.competitorFrequency || 0) * 100;

    // 3. Marketplace Signal (0-100) -> wt 1.2
    score += (kw.marketplaceSignal || 0) * 1.2;

    // 4. Google Demand (Volume normalized roughly)
    const volume = kw.googleSearchVolume || 0;
    const volScore = volume > 10000 ? 50 : volume > 1000 ? 30 : volume > 100 ? 10 : 0;
    score += volScore;

    // 5. Buyer Intent
    const hasIntent = kw.types.some(t => ['Buyer Intent', 'Commercial', 'Transactional'].includes(t));
    if (hasIntent) score += 40;

    // 6. Specificity (Word count)
    // Sweet spot is 3-4 words. Too short = vague. Too long = too rare.
    if (kw.wordCount === 3 || kw.wordCount === 4) score += 20;
    else if (kw.wordCount === 2) score += 10;
    
    // 7. Trend
    score += (kw.trendScore || 0) * 0.5;

    // 8. Listing Coverage (if applicable to target)
    score += (kw.listingCoverage || 0) * 0.5;

    return score;
  }

  /**
   * Translates the raw gap analysis into actionable, prioritized recommendations as per Rule 19.
   */
  public generateRecommendations(analysis: KeywordGapAnalysisResult): GapRecommendation[] {
    const recommendations: GapRecommendation[] = [];

    // Missing High-Value (High Priority)
    analysis.categories['HIGH VALUE MISSING']?.forEach(kw => {
      recommendations.push({
        keyword: kw.keyword,
        category: 'HIGH VALUE MISSING',
        priority: 'HIGH PRIORITY',
        reason: `Used by multiple competitors and highly relevant (Relevance Score: ${Math.round(kw.relevanceScore || 0)}). Not present in your listing.`,
        suggestedPlacement: 'Description + Item Specifics / Bullet Points'
      });
    });

    // Attribute Gaps (High/Medium Priority)
    analysis.categories['ATTRIBUTE GAPS']?.forEach(kw => {
      recommendations.push({
        keyword: kw.keyword,
        category: 'ATTRIBUTE GAPS',
        priority: (kw.competitorFrequency || 0) > 0.5 ? 'HIGH PRIORITY' : 'MEDIUM PRIORITY',
        reason: `Competitors are actively specifying this attribute/feature in their listings.`,
        suggestedPlacement: 'Item Specifics / Backend Attributes'
      });
    });

    // Buyer-Intent Gaps (High/Medium Priority)
    analysis.categories['BUYER-INTENT GAPS']?.forEach(kw => {
      recommendations.push({
        keyword: kw.keyword,
        category: 'BUYER-INTENT GAPS',
        priority: (kw.competitorFrequency || 0) > 0.4 ? 'HIGH PRIORITY' : 'MEDIUM PRIORITY',
        reason: `High conversion-intent keyword targeted by competitors.`,
        suggestedPlacement: 'Description + FAQ'
      });
    });

    // Weakly Covered (Medium Priority)
    analysis.categories['WEAKLY COVERED']?.forEach(kw => {
      recommendations.push({
        keyword: kw.keyword,
        category: 'WEAKLY COVERED',
        priority: 'MEDIUM PRIORITY',
        reason: `Present in your listing, but only in low-weight fields (like description). Competitors use it heavily.`,
        suggestedPlacement: 'Consider moving to Title or Core Attributes without keyword stuffing.'
      });
    });

    // Long-Tail Opportunities (Medium/Low Priority)
    analysis.categories['LONG-TAIL OPPORTUNITIES']?.forEach(kw => {
      recommendations.push({
        keyword: kw.keyword,
        category: 'LONG-TAIL OPPORTUNITIES',
        priority: 'MEDIUM PRIORITY',
        reason: `Specific long-tail query with lower competition. Targeted by competitors.`,
        suggestedPlacement: 'Natural sentence integration in Description.'
      });
    });

    // Sort by Priority
    const sortVal = { 'HIGH PRIORITY': 3, 'MEDIUM PRIORITY': 2, 'LOW PRIORITY': 1 };
    return recommendations.sort((a, b) => sortVal[b.priority] - sortVal[a.priority]);
  }
}
