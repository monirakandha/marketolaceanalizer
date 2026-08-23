import { SeoProfile } from '@marketrank/marketplace-core';

export const WalmartSeoProfile: SeoProfile = {
  marketplace: 'walmart',
  titleRules: {
    minLength: 50,
    maxLength: 75,
    recommendation: 'Brand + Item Name + Model + Style + Key Feature + Pack Count.',
  },
  descriptionRules: {
    maxLength: 4000,
    allowsHtml: true,
    recommendation: 'Include a Short Description (Key Features) and a Long Description.',
  },
  bulletCapabilities: {
    supported: true, // Key Features / Highlights
    maxCount: 10,
    maxLength: 80, // Per highlight
  },
  imageRecommendations: {
    minCount: 4,
    maxCount: 10,
    requiredBackground: 'Seamless White (255,255,255)',
  },
  identifierRequirements: {
    requiresUpc: true,
    requiresBrand: true,
    requiresMpn: false,
  },
  variationRequirements: {
    supportsVariations: true,
    maxVariationThemes: 1, // Usually Variant Group ID based
  },
  tagRules: {
    supported: false, // Relies on description and attributes
    maxTags: 0,
    maxLengthPerTag: 0,
  },
  importantAttributes: ['Brand', 'Manufacturer', 'Assembled Product Dimensions', 'Color'],
  seoWeights: {
    title: 30,
    description: 25,
    attributes: 25,
    images: 10,
    backendKeywords: 10, // Site search keywords
  },
  contentConstraints: [
    'No special characters in title.',
    'Do not include retailer-specific information.',
    'Never insert intent vocabulary automatically unless semantically relevant.',
  ],
  intentVocabulary: ['buy', 'purchase', 'deal', 'cheap', 'discount', 'new'],
};
