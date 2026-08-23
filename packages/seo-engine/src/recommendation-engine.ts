import { ListingWeakness } from './index';

export type RecommendationPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type RecommendationOrigin = 
  | 'Verified Marketplace Data'
  | 'General SEO Best Practice'
  | 'Heuristic Recommendation'
  | 'Experimental/AI Search Recommendation';

export interface SeoRecommendation {
  issue: string;
  reason: string;
  impact: string; // What happens if this isn't fixed
  evidence: string;
  recommendedFix: string;
  example?: string;
  confidence: number;
  priority: RecommendationPriority;
  origin: RecommendationOrigin;
}

export function generateRule22Recommendations(weaknesses: ListingWeakness[], marketplace: string = 'ecommerce'): SeoRecommendation[] {
  const recommendations: SeoRecommendation[] = [];

  for (const w of weaknesses) {
    let priority: RecommendationPriority = 'LOW';
    
    // Base heuristic mapping to requested priorities
    if (w.type === 'CRITICAL') priority = 'CRITICAL';
    else if (w.type === 'WARNING' && w.category === 'TITLE') priority = 'HIGH';
    else if (w.type === 'WARNING') priority = 'MEDIUM';

    let reason = '';
    let impact = '';
    let recommendedFix = w.message;
    let evidence = `Algorithmic analysis of ${marketplace} listing data.`;
    let example = undefined;
    let confidence = 85;
    let origin: RecommendationOrigin = 'Heuristic Recommendation';

    // Rule 22 Examples Mappings
    const msg = w.message.toLowerCase();

    // -- CRITICAL DEFAULTS --
    if (w.category === 'PRICING') {
      priority = 'CRITICAL';
      reason = 'Price is the primary driver of conversion and search visibility.';
      impact = 'Listing may be suppressed, hidden, or unable to be purchased.';
      recommendedFix = 'Ensure a competitive, valid price is set.';
      confidence = 100;
      origin = 'Verified Marketplace Data';
    } else if (w.category === 'ATTRIBUTES' && priority === 'CRITICAL') {
      reason = 'Product attributes power faceted search (sidebar filters).';
      impact = 'Your product becomes entirely invisible when a buyer clicks a filter.';
      evidence = 'Core item specifics or attributes are missing from the payload.';
      confidence = 95;
      origin = 'Verified Marketplace Data';
    } else if (msg.includes('keyword stuffing')) {
      priority = 'CRITICAL';
      reason = 'Search algorithms penalize obvious keyword stuffing.';
      impact = 'Severe ranking penalty or outright delisting.';
      recommendedFix = 'Rewrite title to be human-readable, limiting keyword repetition to a maximum of 2 occurrences.';
      confidence = 90;
    } else if (msg.includes('missing primary')) {
      priority = 'CRITICAL';
      reason = 'The primary keyword tells the search engine exactly what the product is.';
      impact = 'Near-zero visibility for your most important search queries.';
      confidence = 95;
    }

    // -- HIGH DEFAULTS --
    else if (w.category === 'TITLE') {
      if (msg.includes('too short')) {
        priority = 'HIGH';
        reason = 'Title length correlates with long-tail keyword indexing.';
        impact = 'Missing out on high-converting long-tail traffic.';
        recommendedFix = `Expand the title using relevant modifiers up to the ${marketplace} character limit.`;
        confidence = 90;
        origin = 'Verified Marketplace Data';
      } else if (msg.includes('intent')) {
        priority = 'HIGH';
        reason = 'Buyer-intent keywords capture shoppers ready to purchase.';
        impact = 'Lower conversion rate and lower ROAS on ads.';
        confidence = 85;
        origin = 'General SEO Best Practice';
      } else if (msg.includes('tf-idf') || msg.includes('semantic')) {
        priority = 'HIGH';
        reason = 'Semantic density and contextual relevance signals are used by modern AI/search algorithms.';
        impact = 'Lower relevance score for broad-match and thematic queries.';
        confidence = 75;
        origin = 'Experimental/AI Search Recommendation';
      } else {
        priority = 'HIGH';
        reason = 'Titles are the heaviest weighted element in search algorithms.';
        impact = 'Lower organic rank across all terms.';
        origin = 'Heuristic Recommendation';
      }
    } 

    // -- MEDIUM DEFAULTS --
    else if (w.category === 'DESCRIPTION') {
      priority = 'MEDIUM';
      reason = 'Descriptions convert browsers into buyers and provide secondary keyword indexing.';
      impact = 'Decreased conversion rate; missing secondary keyword ranks.';
      origin = 'General SEO Best Practice';
      if (msg.includes('short')) {
        recommendedFix = 'Expand description to clearly outline features, benefits, and use cases. Add an FAQ section if applicable.';
        example = 'e.g., "Q: Is this waterproof? A: Yes, IP68 rated."';
      }
      if (msg.includes('aeo') || msg.includes('answer engine')) {
        reason = 'Answer Engine Optimization (AEO) helps AI overviews recommend your product.';
        origin = 'Experimental/AI Search Recommendation';
        recommendedFix = 'Add explicit Q&A formats that directly answer common buyer questions (e.g., compatibility, dimensions).';
      }
      confidence = 80;
    } 
    
    // -- LOW DEFAULTS --
    else if (w.category === 'MEDIA') {
      priority = msg.includes('missing') ? 'CRITICAL' : 'MEDIUM';
      reason = 'Images build trust and answer visual questions.';
      impact = 'High bounce rate; shoppers leave for a competitor with better images.';
      confidence = 90;
      origin = 'Verified Marketplace Data';
    }

    recommendations.push({
      issue: w.message,
      reason,
      impact,
      evidence,
      recommendedFix,
      example,
      confidence,
      priority,
      origin
    });
  }

  // Sort by priority (CRITICAL -> HIGH -> MEDIUM -> LOW)
  const sortMap: Record<RecommendationPriority, number> = {
    'CRITICAL': 4,
    'HIGH': 3,
    'MEDIUM': 2,
    'LOW': 1
  };

  return recommendations.sort((a, b) => sortMap[b.priority] - sortMap[a.priority]);
}
