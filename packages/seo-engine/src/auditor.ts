import { UnifiedListing } from '@marketrank/types';
import { ScoreCategoryBreakdown, ListingWeakness } from './index';

// Helper to determine if a string contains a word
const containsWord = (text: string, word: string) => text.toLowerCase().includes(word.toLowerCase());
const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

export interface AuditOptions {
  primaryKeyword?: string;
  secondaryKeywords?: string[];
}

export function auditTitle(listing: Partial<UnifiedListing>, options?: AuditOptions): { breakdown: ScoreCategoryBreakdown, weaknesses: ListingWeakness[] } {
  const weaknesses: ListingWeakness[] = [];
  const passedChecks: string[] = [];
  const failedChecks: string[] = [];
  const missingData: string[] = [];
  
  const title = listing.title || '';
  let score = 10;
  
  if (!title) {
    missingData.push('Title');
    weaknesses.push({ type: 'CRITICAL', category: 'TITLE', message: 'Title is completely missing.' });
    score -= 10;
  } else {
    // 1. Title Length
    if (title.length < 50) {
      failedChecks.push('Title too short');
      weaknesses.push({ type: 'CRITICAL', category: 'TITLE', message: 'Title length is too short (under 50 characters). Needs more descriptive keywords.' });
      score -= 3;
    } else if (title.length > 200) {
      failedChecks.push('Title too long');
      weaknesses.push({ type: 'WARNING', category: 'TITLE', message: 'Title length exceeds 200 characters, risking truncation.' });
      score -= 2;
    } else {
      passedChecks.push('Optimal title length');
    }

    // 2. Brand
    if (listing.brand && containsWord(title, listing.brand)) {
      passedChecks.push('Brand in title');
    } else if (listing.brand) {
      failedChecks.push('Brand missing from title');
      weaknesses.push({ type: 'WARNING', category: 'TITLE', message: 'Brand name should be included at the beginning of the title.' });
      score -= 1;
    }

    // 3. Keyword stuffing (heuristic: > 3 of the same word or very low readability)
    const words = title.toLowerCase().split(/\s+/).filter(Boolean);
    const wordCounts = words.reduce((acc, w) => ({ ...acc, [w]: (acc[w] || 0) + 1 }), {} as Record<string, number>);
    const mostFrequentWordCount = Math.max(...Object.values(wordCounts), 0);
    
    if (mostFrequentWordCount > 3) {
      failedChecks.push('Keyword stuffing detected');
      weaknesses.push({ type: 'WARNING', category: 'TITLE', message: 'Potential keyword stuffing detected (repeated words). Focus on natural readability.' });
      score -= 2;
    } else {
      passedChecks.push('No keyword stuffing');
    }
    
    // 4. Duplicate wording (heuristic: exact same phrases)
    // Complex NLP needed for true duplicate wording, basic check done via keyword stuffing.
    
    // 5. Unnecessary words
    const unnecessaryWords = ['best', 'cheap', 'amazing', 'free shipping', '100%', 'buy', 'sale', 'discount', 'new'];
    const foundUnnecessary = unnecessaryWords.filter(w => containsWord(title, w));
    if (foundUnnecessary.length > 0) {
      failedChecks.push('Unnecessary promotional words');
      weaknesses.push({ type: 'WARNING', category: 'TITLE', message: `Title contains unnecessary or promotional/intent words: ${foundUnnecessary.join(', ')}.` });
      score -= 1;
    }

    // 6. Primary Keyword Presence & Prominence
    if (options?.primaryKeyword) {
      const pkLower = options.primaryKeyword.toLowerCase();
      const titleLower = title.toLowerCase();
      const index = titleLower.indexOf(pkLower);
      if (index === -1) {
         failedChecks.push('Primary keyword missing');
         weaknesses.push({ type: 'WARNING', category: 'TITLE', message: `Primary keyword "${options.primaryKeyword}" is missing from the title.` });
         score -= 2;
      } else if (index > 40) {
         failedChecks.push('Primary keyword not prominent');
         weaknesses.push({ type: 'INFO', category: 'TITLE', message: `Primary keyword "${options.primaryKeyword}" is found, but appears late in the title. Move it closer to the front.` });
         score -= 1;
      } else {
         passedChecks.push('Primary keyword prominent');
      }
    }

    // 7. Model Placement
    if (listing.identifiers?.model && !containsWord(title, listing.identifiers.model)) {
       weaknesses.push({ type: 'INFO', category: 'TITLE', message: `Model number "${listing.identifiers.model}" is known but missing from title.` });
    }

    // 8. Product Type Clarity (Category inclusion)
    if (listing.category && !containsWord(title, listing.category)) {
       weaknesses.push({ type: 'INFO', category: 'TITLE', message: `Consider including the product category "${listing.category}" in the title for clarity.` });
    }

    // 9. High-value attribute placement
    if (listing.attributes) {
       const missingAttrs: string[] = [];
       ['size', 'color', 'material'].forEach(attr => {
          const val = Object.entries(listing.attributes || {}).find(([k]) => k.toLowerCase() === attr)?.[1];
          if (val && !containsWord(title, val)) {
             missingAttrs.push(`${attr}: ${val}`);
          }
       });
       if (missingAttrs.length > 0) {
          weaknesses.push({ type: 'INFO', category: 'TITLE', message: `High-value attributes missing from title: ${missingAttrs.join(', ')}.` });
       }
    }
  }

  return {
    breakdown: {
      score: Math.max(score, 0),
      weight: 20,
      passedChecks,
      failedChecks,
      missingData,
      evidence: `Title length is ${title.length} chars.`,
      possibleImprovement: failedChecks.length > 0 ? 'Address failed title checks to improve CTR and indexing.' : 'Title looks well optimized.',
    },
    weaknesses
  };
}

export function auditDescription(listing: Partial<UnifiedListing>, options?: AuditOptions): { breakdown: ScoreCategoryBreakdown, weaknesses: ListingWeakness[] } {
  const weaknesses: ListingWeakness[] = [];
  const passedChecks: string[] = [];
  const failedChecks: string[] = [];
  const missingData: string[] = [];
  
  const desc = listing.description || '';
  let score = 10;
  
  if (!desc) {
    missingData.push('Description');
    weaknesses.push({ type: 'CRITICAL', category: 'DESCRIPTION', message: 'Description is completely missing.' });
    score -= 10;
  } else {
    // 1. Length & Structure
    const wordCount = countWords(desc);
    if (wordCount < 50) {
      failedChecks.push('Description too short');
      weaknesses.push({ type: 'WARNING', category: 'DESCRIPTION', message: 'Description is very brief. Expand to cover features, benefits, and use cases.' });
      score -= 3;
    } else {
      passedChecks.push('Good description length');
    }
    
    // 2. Readability / Formatting (check for line breaks or HTML)
    const hasFormatting = desc.includes('\\n') || (listing.descriptionHtml && listing.descriptionHtml.includes('<'));
    if (!hasFormatting && wordCount > 100) {
      failedChecks.push('Poor readability (wall of text)');
      weaknesses.push({ type: 'WARNING', category: 'DESCRIPTION', message: 'Description appears to be a wall of text. Use bullet points or paragraphs for readability.' });
      score -= 2;
    } else if (hasFormatting) {
      passedChecks.push('Structured format');
    }

    // 3. Trust information & Specifications
    const trustTerms = ['warranty', 'guarantee', 'certified', 'support', 'return'];
    const hasTrust = trustTerms.some(t => containsWord(desc, t));
    if (hasTrust) {
      passedChecks.push('Trust signals found');
    } else {
      failedChecks.push('Missing trust signals');
      weaknesses.push({ type: 'INFO', category: 'DESCRIPTION', message: 'Consider adding trust signals like warranty, support, or return policy to the description.' });
    }
    
    // 4. Feature / Benefit coverage (heuristic: bullet points presence)
    if (listing.bulletPoints && listing.bulletPoints.length >= 3) {
      passedChecks.push('Bullet points present');
    } else if (!listing.bulletPoints || listing.bulletPoints.length === 0) {
      failedChecks.push('Missing bullet points');
      weaknesses.push({ type: 'WARNING', category: 'DESCRIPTION', message: 'No bullet points provided. They are critical for scannability and feature coverage.' });
      score -= 2;
    }

    // 5. Keyword Distribution
    if (options?.primaryKeyword) {
       if (!containsWord(desc, options.primaryKeyword)) {
         failedChecks.push('Primary keyword missing from description');
         weaknesses.push({ type: 'WARNING', category: 'DESCRIPTION', message: `Primary keyword "${options.primaryKeyword}" is missing from the description.` });
         score -= 2;
       } else {
         passedChecks.push('Primary keyword in description');
       }
    }
    
    // 6. Duplication
    if (listing.title && desc.length <= listing.title.length + 20 && desc.toLowerCase().includes(listing.title.toLowerCase())) {
       failedChecks.push('Description duplicates title');
       weaknesses.push({ type: 'CRITICAL', category: 'DESCRIPTION', message: 'Description appears to be a direct copy of the title. Provide unique content.' });
       score -= 3;
    }

    // 7. FAQ Opportunities
    if (!desc.includes('?') && !containsWord(desc, 'how to') && !containsWord(desc, 'what is')) {
       weaknesses.push({ type: 'INFO', category: 'DESCRIPTION', message: 'Consider adding an FAQ section or answering common questions to capture long-tail intent.' });
    }

    // 8. CTA Quality
    const ctas = ['buy now', 'add to cart', 'order today', 'click here'];
    if (!ctas.some(cta => containsWord(desc, cta))) {
       weaknesses.push({ type: 'INFO', category: 'DESCRIPTION', message: 'No clear Call to Action (CTA) found. Consider adding one if the marketplace allows it.' });
    }
  }

  return {
    breakdown: {
      score: Math.max(score, 0),
      weight: 15,
      passedChecks,
      failedChecks,
      missingData,
      evidence: `Description is ${countWords(desc)} words.`,
      possibleImprovement: failedChecks.length > 0 ? 'Expand description and add structured bullet points/trust signals.' : 'Description is well structured.',
    },
    weaknesses
  };
}

export function auditStructuredData(listing: Partial<UnifiedListing>): { breakdown: ScoreCategoryBreakdown, weaknesses: ListingWeakness[] } {
  const weaknesses: ListingWeakness[] = [];
  const passedChecks: string[] = [];
  const failedChecks: string[] = [];
  const missingData: string[] = [];
  
  let score = 10;
  
  // 1. Category
  if (!listing.category) {
    missingData.push('Category');
    failedChecks.push('Missing Category');
    weaknesses.push({ type: 'CRITICAL', category: 'STRUCTURED_DATA' as any, message: 'Product category is missing.' });
    score -= 2;
  } else {
    passedChecks.push('Category provided');
  }

  // 2. Attributes & Item Specifics
  const hasAttributes = listing.attributes && Object.keys(listing.attributes).length > 0;
  const hasItemSpecifics = listing.itemSpecifics && Object.keys(listing.itemSpecifics).length > 0;
  if (!hasAttributes && !hasItemSpecifics) {
    missingData.push('Attributes');
    failedChecks.push('Missing Attributes');
    weaknesses.push({ type: 'CRITICAL', category: 'ATTRIBUTES', message: 'Missing attributes or item specifics. Crucial for faceted search.' });
    score -= 3;
  } else {
    passedChecks.push('Attributes provided');
  }

  // 3. Brand & Identifiers
  if (!listing.brand) {
    missingData.push('Brand');
    failedChecks.push('Missing Brand');
    weaknesses.push({ type: 'WARNING', category: 'STRUCTURED_DATA' as any, message: 'Brand is missing. Use "Generic" or "Unbranded" if applicable, otherwise provide the brand.' });
    score -= 1;
  }
  
  if (!listing.identifiers || Object.keys(listing.identifiers).length === 0) {
    missingData.push('Product Identifiers (UPC/GTIN)');
    failedChecks.push('Missing Identifiers');
    weaknesses.push({ type: 'WARNING', category: 'STRUCTURED_DATA' as any, message: 'Missing product identifiers (GTIN, UPC, MPN). These are required for Google Shopping and many marketplaces.' });
    score -= 2;
  } else {
    passedChecks.push('Identifiers provided');
  }

  // 4. Condition
  if (!listing.condition) {
    missingData.push('Condition');
    weaknesses.push({ type: 'INFO', category: 'STRUCTURED_DATA' as any, message: 'Product condition is missing. Often defaults to "New", but explicit is better.' });
    score -= 1;
  }

  // 5. Media
  if (!listing.images || listing.images.length === 0) {
    missingData.push('Images');
    failedChecks.push('Missing Images');
    weaknesses.push({ type: 'CRITICAL', category: 'MEDIA', message: 'No media/images provided.' });
    score -= 2;
  } else {
    passedChecks.push('Images provided');
  }

  // 6. Shipping & Returns
  if (!listing.delivery) {
    missingData.push('Shipping');
    weaknesses.push({ type: 'INFO', category: 'STRUCTURED_DATA' as any, message: 'Shipping / delivery information is missing.' });
  }
  if (!listing.returnPolicy) {
    missingData.push('Returns');
    weaknesses.push({ type: 'INFO', category: 'STRUCTURED_DATA' as any, message: 'Return policy is missing.' });
  }

  // 7. Variants
  if (listing.variants && listing.variants.length > 0) {
    const missingImages = listing.variants.filter(v => !v.imageUrl);
    if (missingImages.length > 0) {
      weaknesses.push({ type: 'WARNING', category: 'STRUCTURED_DATA' as any, message: `Found ${missingImages.length} variants without specific images.` });
    }
  }

  // 8. High-value missing attributes
  const attrKeys = Object.keys(listing.attributes || {}).map(k => k.toLowerCase());
  const isApparel = listing.category?.toLowerCase().includes('clothing') || listing.category?.toLowerCase().includes('apparel');
  if (isApparel) {
    if (!attrKeys.some(k => k.includes('size'))) weaknesses.push({ type: 'WARNING', category: 'ATTRIBUTES', message: 'Apparel listing is missing Size attribute.' });
    if (!attrKeys.some(k => k.includes('color'))) weaknesses.push({ type: 'WARNING', category: 'ATTRIBUTES', message: 'Apparel listing is missing Color attribute.' });
  }

  return {
    breakdown: {
      score: Math.max(score, 0),
      weight: 15,
      passedChecks,
      failedChecks,
      missingData,
      evidence: `Found ${Object.keys(listing.attributes || {}).length} attributes.`,
      possibleImprovement: failedChecks.length > 0 ? 'Fill out all recommended structured data fields (Brand, Identifiers, Attributes).' : 'Structured data is complete.',
    },
    weaknesses
  };
}
