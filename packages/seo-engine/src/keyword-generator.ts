import { Keyword, KeywordClassification, UnifiedListing } from '@marketrank/types';
import { tokenize, generateNGrams, mergeKeywords, filterStopwords, generateLongTailCombinations } from './keyword-engine';
import { getSemanticallyRelevantModifiers } from './keyword-modifiers';

// We import GoogleAdsProvider dynamically or assume they are passed via context,
// because hard-importing from provider-core might cause issues if not configured.
// To satisfy Rule 13 (Provider Manager), we will wrap external calls in robust try/catches.

export interface GenerationContext {
  listing?: UnifiedListing;
  productMaster?: Record<string, any>;
  competitorListings?: UnifiedListing[];
  marketplaceSearchResults?: string[];
  localModifiers?: string[];
  enableAi?: boolean;
  
  // External Provider Interfaces (Passed via context to decouple seo-engine from provider-core implementation details)
  providers?: {
    googleAds?: {
      generateKeywordIdeas: (query: string) => Promise<{ keyword: string, searchVolume: number, competition: number, cpc: number }[]>;
    };
    googleTrends?: {
      getRelatedQueries: (query: string) => Promise<{ keyword: string, trendScore: number }[]>;
    };
    gemini?: {
      generateKeywords: (contextText: string) => Promise<{ keyword: string, classification: KeywordClassification }[]>;
    };
  };
}

/**
 * Generates and orchestrates a comprehensive list of related keywords from multiple sources.
 */
export async function generateRelatedKeywords(context: GenerationContext): Promise<Keyword[]> {
  const generated: Keyword[] = [];

  const baseTerms = new Set<string>();

  // 1. Extract from Current Listing
  if (context.listing) {
    const listingText = [
      context.listing.title,
      context.listing.subtitle,
      context.listing.category,
      context.listing.subcategory,
      ...(context.listing.breadcrumbs || []),
      context.listing.description,
      ...(context.listing.bulletPoints || []),
      ...(context.listing.tags || []),
      ...(context.listing.badges || []),
      ...(Object.values(context.listing.attributes || {})),
      ...(Object.values(context.listing.itemSpecifics || {})),
      ...(Object.values(context.listing.specifications || {}))
    ].filter(Boolean).join(' ');

    const tokens = filterStopwords(tokenize(listingText));
    const ngrams = Array.from(new Set(generateNGrams(tokens, 1, 5)));
    
    ngrams.forEach(gram => {
      if (gram.trim().length > 2) {
        baseTerms.add(gram);
        generated.push(createKeyword(gram, 'Current Listing', classifyNgram(gram, 'Current Listing')));
      }
    });
  }

  // 2. Extract from Product Master
  if (context.productMaster) {
    const pmText = Object.values(context.productMaster).filter(v => typeof v === 'string').join(' ');
    const tokens = filterStopwords(tokenize(pmText));
    const ngrams = Array.from(new Set(generateNGrams(tokens, 1, 5)));
    ngrams.forEach(gram => {
      if (gram.trim().length > 2) {
        baseTerms.add(gram);
        generated.push(createKeyword(gram, 'Product Master', ['Entity', 'Attribute']));
      }
    });
  }

  // 3. Extract from Competitor Vocabulary
  if (context.competitorListings && context.competitorListings.length > 0) {
    context.competitorListings.forEach(comp => {
      const compText = [comp.title, comp.category, ...(comp.tags || [])].filter(Boolean).join(' ');
      const tokens = filterStopwords(tokenize(compText));
      const ngrams = Array.from(new Set(generateNGrams(tokens, 1, 5)));
      ngrams.forEach(gram => {
        if (gram.trim().length > 2) {
          generated.push(createKeyword(gram, 'Competitor', classifyNgram(gram, 'Competitor')));
        }
      });
    });
  }

  // 4. Extract from Marketplace Search Results
  if (context.marketplaceSearchResults && context.marketplaceSearchResults.length > 0) {
    const srText = context.marketplaceSearchResults.join(' ');
    const tokens = filterStopwords(tokenize(srText));
    const ngrams = Array.from(new Set(generateNGrams(tokens, 1, 5)));
    ngrams.forEach(gram => {
      if (gram.trim().length > 2) {
        generated.push(createKeyword(gram, 'Marketplace Search', ['Marketplace Specific']));
      }
    });
  }

  // 5. Local Modifiers (Permutations - Rules 51, 14, 15)
  // Extract specific attributes and contexts directly from the listing if available
  const extractedAttributes = context.listing?.attributes 
    ? Object.values(context.listing.attributes).filter(v => typeof v === 'string').map(v => v.split(' ')[0]) 
    : [];
  
  const extractedItemSpecifics = context.listing?.itemSpecifics 
    ? Object.values(context.listing.itemSpecifics).filter(v => typeof v === 'string') 
    : [];

  const rawListingText = [
    context.listing?.title,
    context.listing?.description,
    ...extractedAttributes,
    ...extractedItemSpecifics
  ].filter(Boolean).join(' ').toLowerCase();

  // We permute the top base terms as seeds (Rule 14)
  const primaryTerms = Array.from(baseTerms).slice(0, 10);

  // Generate for each seed keyword systematically
  primaryTerms.forEach(seed => {
    // Rule 15: Retrieve only semantically relevant combinations instead of blinding prepending every modifier
    const semanticMods = getSemanticallyRelevantModifiers(seed, rawListingText);

    const modifiers = [
      ...(context.localModifiers || []), 
      ...semanticMods.attributes,
      ...extractedAttributes
    ].filter(Boolean);

    const contextsToUse = [
      ...semanticMods.contexts,
      ...extractedItemSpecifics
    ].filter(Boolean);

    const combos = generateLongTailCombinations(seed, modifiers, contextsToUse);
    combos.forEach(longTail => {
      // Ensure we don't accidentally push the exact seed again without modifiers
      if (longTail !== seed) {
        generated.push(createKeyword(longTail, 'Local Modifiers', classifyNgram(longTail, 'Local Modifiers')));
      }
    });
  });

  // 6. Google Ads Provider (Optional)
  if (context.providers?.googleAds && primaryTerms.length > 0) {
    try {
      // Query based on the strongest primary term
      const query = primaryTerms[0];
      const adsIdeas = await context.providers.googleAds.generateKeywordIdeas(query);
      
      adsIdeas.forEach(idea => {
        const kw = createKeyword(idea.keyword, 'Google Ads', classifyNgram(idea.keyword, 'Google Ads'));
        kw.googleSearchVolume = idea.searchVolume;
        kw.googleCompetition = idea.competition;
        kw.averageCpc = idea.cpc;
        generated.push(kw);
      });
    } catch (e) {
      console.warn("Google Ads generation failed, falling back to local dataset.", e);
    }
  }

  // 7. Google Trends Provider (Optional)
  if (context.providers?.googleTrends && primaryTerms.length > 0) {
    try {
      const query = primaryTerms[0];
      const trends = await context.providers.googleTrends.getRelatedQueries(query);
      
      trends.forEach(trend => {
        const kw = createKeyword(trend.keyword, 'Google Trends', ['Seasonal', 'Semantic']);
        kw.trendScore = trend.trendScore;
        generated.push(kw);
      });
    } catch (e) {
      console.warn("Google Trends generation failed, falling back to local dataset.", e);
    }
  }

  // 8. Gemini Provider (Optional / AI enabled)
  if (context.enableAi && context.providers?.gemini && primaryTerms.length > 0) {
    try {
      const contextText = `Generate SEO keywords for: ${primaryTerms.slice(0, 5).join(', ')}`;
      const aiIdeas = await context.providers.gemini.generateKeywords(contextText);
      
      aiIdeas.forEach(idea => {
        generated.push(createKeyword(idea.keyword, 'AI Suggested', ['AI Suggested', idea.classification || 'Semantic']));
      });
    } catch (e) {
      console.warn("AI generation failed, falling back to local deterministic generation.", e);
    }
  }

  // Run through deduplication and aggregation rule 49
  return mergeKeywords(generated);
}

/**
 * Helper to construct a base Keyword object
 */
function createKeyword(word: string, source: string, classifications: KeywordClassification[] = []): Keyword {
  return {
    keyword: word,
    normalizedKeyword: word.toLowerCase().trim(),
    types: classifications,
    intent: [],
    sources: [source],
    wordCount: word.split(/\s+/).length,
    titlePresence: false,
    descriptionPresence: false,
    attributePresence: false,
    observedRanks: []
  };
}

/**
 * Basic heuristic classification for n-grams based on Rule 46 tags.
 */
function classifyNgram(text: string, source: string): KeywordClassification[] {
  const classes: KeywordClassification[] = [];
  const words = text.split(/\s+/).length;
  
  if (words <= 2) classes.push('Short Tail');
  if (words >= 3) classes.push('Long Tail');
  
  const lower = text.toLowerCase();
  
  if (source === 'Competitor') classes.push('Competitor');
  if (source === 'Marketplace Search') classes.push('Marketplace Specific');
  if (source === 'Google Ads' || source === 'Google Trends') classes.push('Google Search');
  
  // Informational & Question
  if (/\b(how|what|why|when|where|who|guide|tutorial|manual|tips)\b/.test(lower)) {
    classes.push('Question');
    classes.push('Informational');
  }
  
  // Comparison
  if (/\b(vs|versus|compare|better|best|alternative|difference)\b/.test(lower)) {
    classes.push('Comparison');
  }
  
  // Buyer Intent & Transactional & Commercial
  if (/\b(buy|cheap|price|cost|sale|discount|coupon|deal|order|purchase)\b/.test(lower)) {
    classes.push('Buyer Intent');
    classes.push('Transactional');
    classes.push('Commercial');
  }

  // Feature, Specification, Attribute
  if (/\b(size|color|weight|dimension|4k|1080p|wireless|bluetooth|usb|hdmi|specs|material)\b/.test(lower)) {
    classes.push('Feature');
    classes.push('Specification');
    classes.push('Attribute');
  }

  // Benefit
  if (/\b(save|improve|fast|easy|durable|long lasting|guaranteed|premium|luxury)\b/.test(lower)) {
    classes.push('Benefit');
  }

  // Problem/Solution
  if (/\b(fix|prevent|stop|cure|solve|repair|relief|protect)\b/.test(lower)) {
    classes.push('Problem/Solution');
  }

  // Use Case
  if (/\b(for|indoor|outdoor|travel|home|office|gym|workout|camping|daily)\b/.test(lower)) {
    classes.push('Use Case');
  }

  // Audience
  if (/\b(men|women|kids|baby|toddler|adults|professional|beginner|students|seniors)\b/.test(lower)) {
    classes.push('Audience');
  }

  // Compatibility
  if (/\b(compatible|fits|replace|replacement|works with|for iphone|for samsung)\b/.test(lower)) {
    classes.push('Compatibility');
  }

  // Seasonal
  if (/\b(summer|winter|spring|fall|christmas|holiday|gift|halloween|easter|valentine)\b/.test(lower)) {
    classes.push('Seasonal');
  }

  // Location
  if (/\b(near me|local|usa|uk|canada|australia|europe|made in)\b/.test(lower)) {
    classes.push('Location');
  }

  // Trend
  if (/\b(2024|2025|2026|new|latest|trending|viral|popular)\b/.test(lower)) {
    classes.push('Trend');
  }

  if (classes.length === 0) {
    classes.push('Semantic');
  }

  // De-duplicate any accidental duplicate pushes
  return Array.from(new Set(classes));
}
