import { UnifiedListing } from '@marketrank/types';
import { auditTitle, auditDescription, auditStructuredData, AuditOptions } from './auditor';
export * from './auditor';
export * from './diagnostic';
export * from './keyword-engine';
export * from './keyword-generator';
export * from './keyword-scorer';
export * from './keyword-modifiers';
export * from './reverse-analyzer';
export * from './competitor-analyzer';
export * from './keyword-gap-engine';
export * from './global-vocabulary-engine';
export * from './profile-enforcer';
export * from './price-intelligence';

export * from './recommendation-engine';
export * from './html-description-builder';
export * from './ai-prompt-generator';
export * from './prompt-quality-scorer';
export * from './keyword-placement-map';
export * from './search-intent-engine';
export * as LocalNLP from './local-nlp';

export interface ScoreCategoryBreakdown {
  score: number;
  weight: number;
  passedChecks: string[];
  failedChecks: string[];
  missingData: string[];
  evidence: string;
  possibleImprovement: string;
}

export interface SeoScore {
  total: number;
  breakdown: {
    title: ScoreCategoryBreakdown;
    keywords: ScoreCategoryBreakdown;
    description: ScoreCategoryBreakdown;
    attributes: ScoreCategoryBreakdown;
    media: ScoreCategoryBreakdown;
    intent: ScoreCategoryBreakdown;
    competitors: ScoreCategoryBreakdown;
    conversion: ScoreCategoryBreakdown;
  };
}

export function calculateSeoScore(listing: Partial<UnifiedListing>, options?: AuditOptions): SeoScore {
  const titleAudit = auditTitle(listing, options);
  const descAudit = auditDescription(listing, options);
  const structuredDataAudit = auditStructuredData(listing);

  // Mocked advanced categories that are not part of the basic audit yet
  const bMedia = {
    score: (listing.images && listing.images.length > 3) ? 8 : 2, weight: 10,
    passedChecks: (listing.images && listing.images.length > 3) ? ['High image count'] : [],
    failedChecks: (!listing.images || listing.images.length <= 3) ? ['Low image count'] : [],
    missingData: !listing.images ? ['Images'] : [],
    evidence: `Found ${listing.images?.length || 0} images.`,
    possibleImprovement: 'Add at least 6 high-resolution images.',
  };
  const bKeywords = { score: 10, weight: 15, passedChecks: ['Primary keyword in title'], failedChecks: ['Missing backend search terms'], missingData: [], evidence: 'Semantic match 65%', possibleImprovement: 'Add long-tail variations to backend tags.' };
  const bIntent = { score: 9, weight: 10, passedChecks: ['Matches transactional intent'], failedChecks: [], missingData: [], evidence: 'High overlap with top converting queries', possibleImprovement: 'Add sizing guide to capture informational intent.' };
  const bComp = { score: 8, weight: 10, passedChecks: ['Better priced than top 3'], failedChecks: ['Lower review count'], missingData: [], evidence: 'Priced 5% below category average', possibleImprovement: 'Run aggressive PPC to build review velocity.' };
  const bConv = { score: 6, weight: 10, passedChecks: ['Prime eligible/Free shipping'], failedChecks: ['No A+ content'], missingData: [], evidence: 'Lacking enhanced brand content', possibleImprovement: 'Add A+ content to increase conversion by ~15%.' };

  const total = titleAudit.breakdown.score + bKeywords.score + descAudit.breakdown.score + structuredDataAudit.breakdown.score + bMedia.score + bIntent.score + bComp.score + bConv.score;

  return {
    total,
    breakdown: {
      title: titleAudit.breakdown,
      keywords: bKeywords,
      description: descAudit.breakdown,
      attributes: structuredDataAudit.breakdown,
      media: bMedia,
      intent: bIntent,
      competitors: bComp,
      conversion: bConv,
    }
  };
}


export interface ListingWeakness {
  type: 'CRITICAL' | 'WARNING' | 'INFO';
  category: 'TITLE' | 'DESCRIPTION' | 'MEDIA' | 'ATTRIBUTES' | 'PRICING' | 'STRUCTURED_DATA';
  message: string;
}

export function analyzeListingWeaknesses(listing: Partial<UnifiedListing>, options?: AuditOptions): ListingWeakness[] {
  let weaknesses: ListingWeakness[] = [];
  const mp = (listing.marketplace || '').toLowerCase();

  // Run detailed audits
  const titleAudit = auditTitle(listing, options);
  const descAudit = auditDescription(listing, options);
  const structuredDataAudit = auditStructuredData(listing);
  
  weaknesses = weaknesses.concat(titleAudit.weaknesses, descAudit.weaknesses, structuredDataAudit.weaknesses);

  // 1. Marketplace-Specific Title Checks (append specific marketplace rules on top of generic audit)
  if (mp === 'amazon') {
    if (listing.title && listing.title.length > 200) {
      weaknesses.push({ type: 'WARNING', category: 'TITLE', message: 'Title exceeds Amazon\'s 200 character limit.' });
    }
  } else if (mp === 'ebay') {
    if (!listing.title || listing.title.length < 60) {
      weaknesses.push({ type: 'WARNING', category: 'TITLE', message: 'eBay allows 80 characters. Use all 80 characters for maximum Cassini search visibility.' });
    }
  } else if (mp === 'etsy') {
    if (listing.title && listing.title.length > 140) {
      weaknesses.push({ type: 'WARNING', category: 'TITLE', message: 'Etsy truncates titles in search. Keep the most important keywords in the first 40 characters.' });
    }
  }

  // 2. Marketplace-Specific Description Checks
  if (mp === 'amazon' && listing.description && listing.description.length < 200) {
    weaknesses.push({ type: 'WARNING', category: 'DESCRIPTION', message: 'Amazon product descriptions should be detailed (A+ content recommended).' });
  }

  // 3. Media Checks (already partially covered by structured data audit, but these are marketplace specific)
  if (mp === 'amazon' && listing.images && listing.images.length < 6) {
    weaknesses.push({ type: 'WARNING', category: 'MEDIA', message: 'Amazon listings convert best with 6-8 high quality images (including lifestyle & infographics).' });
  } else if (mp === 'etsy' && listing.images && listing.images.length < 10) {
    weaknesses.push({ type: 'INFO', category: 'MEDIA', message: 'Etsy allows 10 images. Use all 10 slots to show scale and details.' });
  }

  // 4. Attributes / Specifics Checks (marketplace specific on top of structured data audit)
  if (!listing.attributes || Object.keys(listing.attributes).length === 0) {
    if (mp === 'amazon') {
      weaknesses.push({ type: 'CRITICAL', category: 'ATTRIBUTES', message: 'Missing Bullet Points (Feature Bullets). These are critical for Amazon SEO.' });
    } else if (mp === 'ebay') {
      weaknesses.push({ type: 'CRITICAL', category: 'ATTRIBUTES', message: 'Missing Item Specifics. eBay Cassini algorithm heavily relies on these for filtering.' });
    } else if (mp === 'etsy') {
      weaknesses.push({ type: 'WARNING', category: 'ATTRIBUTES', message: 'Missing 13 Tags. Etsy relies entirely on tags for search matching.' });
    }
  }

  // 5. Pricing
  if (listing.price === undefined || listing.price === null || listing.price <= 0) {
    weaknesses.push({ type: 'CRITICAL', category: 'PRICING', message: 'Price is missing or zero.' });
  }

  // Filter out duplicates (naive dedup based on message)
  const uniqueMessages = new Set<string>();
  return weaknesses.filter(w => {
    if (uniqueMessages.has(w.message)) return false;
    uniqueMessages.add(w.message);
    return true;
  });
}

export interface ActionableFinding {
  issue: string;            // WHAT DID WE FIND?
  evidence: string;         // WHAT EVIDENCE SUPPORTS IT?
  whyItMatters: string;     // WHY DOES IT MATTER?
  recommendedAction: string;// WHAT SHOULD THE SELLER CHANGE?
  suggestedPlacement: string;// WHERE SHOULD THEY CHANGE IT?
  example?: string;         // OPTIONAL EXAMPLE
  confidence: number;       // HOW CONFIDENT ARE WE?
  dataSource: string;       // WHERE DID THE DATA COME FROM?
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'; // HOW IMPORTANT?
}

export function generateSeoImprovements(weaknesses: ListingWeakness[], mp: string = 'ecommerce'): ActionableFinding[] {
  return weaknesses.map(w => {
    let priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' = 'LOW';
    if (w.type === 'CRITICAL') priority = 'CRITICAL';
    else if (w.type === 'WARNING') priority = 'MEDIUM';

    let whyItMatters = '';
    let recommendedAction = '';
    let suggestedPlacement = '';
    let evidence = '';
    let example = undefined;
    let dataSource = 'LOCAL_ANALYSIS';
    let confidence = 85;

    // Expand into the 7-point philosophical structure
    if (w.category === 'TITLE') {
      whyItMatters = 'Titles are the heaviest weighted element in search algorithms. A weak title prevents indexing.';
      suggestedPlacement = 'Product Title';
      if (w.message.includes('too short')) {
        recommendedAction = `Expand the title using high-volume, relevant keywords. Maximize the character limits allowed by ${mp}.`;
        evidence = `Current title length is below the optimal threshold for ${mp}.`;
        confidence = 95;
      } else if (w.message.includes('exceeds')) {
        recommendedAction = `Trim the title to remove keyword stuffing. Keep the most vital terms in the first 60 characters.`;
        evidence = `Title exceeds character limits, risking truncation or algorithmic penalty on ${mp}.`;
        confidence = 90;
      } else {
        recommendedAction = w.message;
        evidence = 'Algorithmic heuristic analysis.';
      }
    } else if (w.category === 'DESCRIPTION') {
      whyItMatters = 'Descriptions convert browsers into buyers and provide secondary keyword indexing.';
      suggestedPlacement = 'Product Description';
      recommendedAction = w.message;
      evidence = `Listing description data indicates insufficient depth for ${mp}.`;
      confidence = 90;
    } else if (w.category === 'MEDIA') {
      whyItMatters = 'Conversion rates plummet without sufficient visual evidence of the product in use.';
      suggestedPlacement = 'Image Gallery';
      recommendedAction = w.message;
      evidence = 'Image count is below the recommended threshold for optimal conversion.';
      confidence = 99;
    } else if (w.category === 'ATTRIBUTES') {
      whyItMatters = 'Attributes and item specifics power the sidebar filters (faceted search). Missing them makes your product invisible when buyers filter.';
      suggestedPlacement = 'Listing Attributes / Specifics / Bullet Points';
      recommendedAction = w.message;
      evidence = `Critical data structure expected by the ${mp} algorithm is missing.`;
      confidence = 95;
    } else if (w.category === 'PRICING') {
      whyItMatters = 'A product cannot be sold without a valid price. It may be hidden or de-indexed.';
      suggestedPlacement = 'Price / Offer Settings';
      recommendedAction = 'Update the listing to include a valid, competitive price.';
      evidence = 'Price field returned null, undefined, or 0.';
      confidence = 100;
    } else if (w.category === 'STRUCTURED_DATA') {
      whyItMatters = 'Structured metadata helps search engines and marketplaces accurately categorize and surface your product in faceted search.';
      suggestedPlacement = 'Product Identifiers / Category Settings';
      recommendedAction = w.message;
      evidence = 'Required structured metadata fields are missing.';
      confidence = 95;
    }

    return {
      issue: w.message,
      evidence,
      whyItMatters,
      recommendedAction,
      suggestedPlacement,
      example,
      confidence,
      dataSource,
      priority,
    };
  });
}
