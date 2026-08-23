import { ProductMaster, UnifiedListing } from '@marketrank/types';
import { SeoRecommendation } from './recommendation-engine';


export interface PromptGeneratorContext {
  productMaster: ProductMaster;
  currentListing?: UnifiedListing;
  targetMarketplace: string;
  keywordIntelligence?: {
    primary?: string[];
    secondary?: string[];
    longTail?: string[];
    semantic?: string[];
    buyerIntent?: string[];
    competitorGaps?: string[];
    trendKeywords?: string[];
  };
  competitorsContext?: string;
  recommendations?: SeoRecommendation[];
}

export function generateSeoPrompt(context: PromptGeneratorContext): string {
  const { 
    productMaster, 
    currentListing, 
    targetMarketplace, 
    keywordIntelligence,
    competitorsContext,
    recommendations = [] 
  } = context;

  // Build the factual baseline from Product Master
  let facts = '';
  facts += `- Product Name: ${productMaster.name || 'Unknown'}\n`;
  if (productMaster.brand) facts += `- Brand: ${productMaster.brand}\n`;
  if (productMaster.category) facts += `- Category: ${productMaster.category}\n`;
  
  if (productMaster.features && productMaster.features.length > 0) {
    facts += `- Features: ${productMaster.features.join(' | ')}\n`;
  }
  if (productMaster.specifications && Object.keys(productMaster.specifications).length > 0) {
    facts += `- Specifications: ${JSON.stringify(productMaster.specifications)}\n`;
  }
  if (productMaster.compatibility && productMaster.compatibility.length > 0) {
    facts += `- Compatibility: ${productMaster.compatibility.join(' | ')}\n`;
  }
  if (productMaster.certifications && productMaster.certifications.length > 0) {
    facts += `- Certifications: ${productMaster.certifications.join(' | ')}\n`;
  }
  
  let currentContext = 'N/A';
  if (currentListing) {
    currentContext = `- Current Title: ${currentListing.title || 'N/A'}\n`;
    currentContext += `- Current Description: ${currentListing.description || 'N/A'}\n`;
    if (currentListing.attributes && Object.keys(currentListing.attributes).length > 0) {
      currentContext += `- Current Attributes: ${JSON.stringify(currentListing.attributes)}\n`;
    }
  }

  let keywordsContext = 'N/A';
  if (keywordIntelligence) {
    keywordsContext = '';
    if (keywordIntelligence.primary) keywordsContext += `Primary: ${keywordIntelligence.primary.join(', ')}\n`;
    if (keywordIntelligence.secondary) keywordsContext += `Secondary: ${keywordIntelligence.secondary.join(', ')}\n`;
    if (keywordIntelligence.longTail) keywordsContext += `Long Tail: ${keywordIntelligence.longTail.join(', ')}\n`;
    if (keywordIntelligence.semantic) keywordsContext += `Semantic: ${keywordIntelligence.semantic.join(', ')}\n`;
    if (keywordIntelligence.buyerIntent) keywordsContext += `Buyer Intent: ${keywordIntelligence.buyerIntent.join(', ')}\n`;
    if (keywordIntelligence.competitorGaps) keywordsContext += `Competitor Gaps: ${keywordIntelligence.competitorGaps.join(', ')}\n`;
    if (keywordIntelligence.trendKeywords) keywordsContext += `Trend Keywords: ${keywordIntelligence.trendKeywords.join(', ')}\n`;
  }

  let insightsContext = 'N/A';
  if (recommendations.length > 0) {
    insightsContext = '';
    recommendations.forEach(c => {
      insightsContext += `- ${c.issue} (Fix: ${c.recommendedFix})\n`;
    });
  }

  return `
ROLE
You are an expert marketplace SEO strategist, ecommerce copywriter, semantic SEO specialist and conversion optimization professional.

MARKETPLACE
${targetMarketplace}

PRODUCT DATA
${facts.trim() || 'N/A'}

CURRENT LISTING
${currentContext.trim() || 'N/A'}

KEYWORD INTELLIGENCE
${keywordsContext.trim() || 'N/A'}

COMPETITORS
${competitorsContext || 'N/A'}

SEO ISSUES
${insightsContext.trim() || 'N/A'}

OBJECTIVE
Rewrite and optimize the listing for marketplace search visibility, Google discoverability, relevance, readability and conversion without keyword stuffing.

REQUIREMENTS
Produce:
1. SEO title
2. Alternative title variants
3. Primary keyword
4. Secondary keywords
5. Supporting keywords
6. Long-tail keyword set
7. Semantic/entity keywords
8. Keyword placement strategy
9. Optimized bullet points
10. Clean HTML description
11. Item-specific recommendations
12. FAQ
13. Conversion improvements
14. Missing product-data checklist
15. Marketplace SEO checklist
16. Google SEO considerations
17. AI-search/GEO considerations

FACTUAL SAFETY
Never invent missing attributes.
Use [NEEDS PRODUCT DATA] if required information is unavailable.
`.trim();
}
