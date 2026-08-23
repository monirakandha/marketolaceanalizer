export interface PromptQualityScore {
  productContext: number;
  keywordContext: number;
  competitorContext: number;
  instructions: number;
  factualConstraints: number;
  outputStructure: number;
  marketplaceSpecificity: number;
  overallScore: number;
}

export function analyzePromptQuality(promptText: string): PromptQualityScore {
  const text = promptText.toUpperCase();
  let productContext = 0;
  let keywordContext = 0;
  let competitorContext = 0;
  let instructions = 0;
  let factualConstraints = 0;
  let outputStructure = 0;
  let marketplaceSpecificity = 0;

  // Product Context (max 100)
  if (text.includes('PRODUCT DATA')) productContext += 30;
  if (text.includes('BRAND:') || text.includes('FEATURES:')) productContext += 35;
  if (!text.includes('PRODUCT DATA\nN/A')) productContext += 35;

  // Keyword Context (max 100)
  if (text.includes('KEYWORD INTELLIGENCE')) keywordContext += 20;
  if (text.includes('PRIMARY:')) keywordContext += 30;
  if (text.includes('SECONDARY:')) keywordContext += 20;
  if (text.includes('LONG TAIL:')) keywordContext += 15;
  if (text.includes('BUYER INTENT:')) keywordContext += 15;
  if (text.includes('KEYWORD INTELLIGENCE\nN/A')) keywordContext = 0;

  // Competitor Context (max 100)
  if (text.includes('COMPETITORS')) competitorContext += 40;
  if (!text.includes('COMPETITORS\nN/A')) competitorContext += 60;

  // Instructions (max 100)
  if (text.includes('OBJECTIVE')) instructions += 20;
  if (text.includes('REWRITE AND OPTIMIZE')) instructions += 30;
  if (text.includes('REQUIREMENTS')) instructions += 50;

  // Factual Constraints (max 100)
  if (text.includes('FACTUAL SAFETY')) factualConstraints += 40;
  if (text.includes('NEVER INVENT MISSING ATTRIBUTES')) factualConstraints += 30;
  if (text.includes('[NEEDS PRODUCT DATA]')) factualConstraints += 30;

  // Output Structure (max 100)
  if (text.includes('1. SEO TITLE')) outputStructure += 20;
  if (text.includes('9. OPTIMIZED BULLET POINTS')) outputStructure += 20;
  if (text.includes('10. CLEAN HTML DESCRIPTION')) outputStructure += 20;
  if (text.includes('12. FAQ')) outputStructure += 20;
  if (text.includes('17. AI-SEARCH/GEO CONSIDERATIONS')) outputStructure += 20;

  // Marketplace Specificity (max 100)
  if (text.includes('MARKETPLACE')) marketplaceSpecificity += 50;
  if (!text.includes('MARKETPLACE\nN/A') && !text.includes('MARKETPLACE\nECOMMERCE')) marketplaceSpecificity += 50;

  // Cap all scores at 100
  productContext = Math.min(100, productContext);
  keywordContext = Math.min(100, keywordContext);
  competitorContext = Math.min(100, competitorContext);
  instructions = Math.min(100, instructions);
  factualConstraints = Math.min(100, factualConstraints);
  outputStructure = Math.min(100, outputStructure);
  marketplaceSpecificity = Math.min(100, marketplaceSpecificity);

  // Overall Score (Weighted Average)
  // Emphasis on Factual Constraints and Product Context
  const overallScore = Math.round(
    (productContext * 0.20) +
    (keywordContext * 0.15) +
    (competitorContext * 0.10) +
    (instructions * 0.10) +
    (factualConstraints * 0.20) +
    (outputStructure * 0.15) +
    (marketplaceSpecificity * 0.10)
  );

  return {
    productContext,
    keywordContext,
    competitorContext,
    instructions,
    factualConstraints,
    outputStructure,
    marketplaceSpecificity,
    overallScore
  };
}
