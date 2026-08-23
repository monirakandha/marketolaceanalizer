import { SeoProfile } from '@marketrank/marketplace-core';

export const AliExpressSeoProfile: SeoProfile = {
  marketplace: 'aliexpress',
  titleRules: {
    minLength: 50,
    maxLength: 128,
    recommendation: 'Highly descriptive, keyword-stuffed titles. Cover all synonyms.',
  },
  descriptionRules: {
    maxLength: 50000,
    allowsHtml: true, // Highly visual HTML descriptions are the norm
    recommendation: 'Use heavy imagery, gifs, and detailed specs within the description body.',
  },
  bulletCapabilities: {
    supported: false, // Usually handled via custom HTML in description
    maxCount: 0,
    maxLength: 0,
  },
  imageRecommendations: {
    minCount: 5,
    maxCount: 6,
    requiredBackground: 'White or contextual', // Video is highly recommended
  },
  identifierRequirements: {
    requiresUpc: false,
    requiresBrand: false,
    requiresMpn: false,
  },
  variationRequirements: {
    supportsVariations: true,
    maxVariationThemes: 2,
  },
  tagRules: {
    supported: false, // Rely on title and item specifics
    maxTags: 0,
    maxLengthPerTag: 0,
  },
  importantAttributes: ['Brand Name', 'Origin', 'Material', 'Model Number'],
  seoWeights: {
    title: 45,
    description: 15,
    attributes: 25,
    images: 15,
    backendKeywords: 0,
  },
  contentConstraints: [
    'Must specify shipping origins clearly.',
    'Include comprehensive variants in title if applicable.',
    'Never insert intent vocabulary automatically unless semantically relevant.',
  ],
  intentVocabulary: ['variants', 'compatibility', 'value', 'international purchase terminology'],
};
