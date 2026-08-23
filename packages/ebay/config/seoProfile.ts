import { SeoProfile } from '@marketrank/marketplace-core';

export const EbaySeoProfile: SeoProfile = {
  marketplace: 'ebay',
  titleRules: {
    minLength: 40,
    maxLength: 80,
    recommendation: 'Maximize 80 characters. Place keywords first. Avoid punctuation.',
  },
  descriptionRules: {
    maxLength: 4000, // Practically unlimited, but good practice
    allowsHtml: true,
    recommendation: 'Use mobile-friendly HTML. Keep it clean and use H tags for keywords.',
  },
  bulletCapabilities: {
    supported: false, // eBay doesn't have standard "bullets" outside of description
    maxCount: 0,
    maxLength: 0,
  },
  imageRecommendations: {
    minCount: 4,
    maxCount: 24, // eBay allows up to 24 free images
    requiredBackground: 'White or Light Grey',
  },
  identifierRequirements: {
    requiresUpc: true,
    requiresBrand: true,
    requiresMpn: true,
  },
  variationRequirements: {
    supportsVariations: true,
    maxVariationThemes: 5,
  },
  tagRules: {
    supported: false, // Item specifics act as tags
    maxTags: 0,
    maxLengthPerTag: 0,
  },
  importantAttributes: ['Brand', 'MPN', 'Condition', 'Type', 'Model', 'Color'], // Item Specifics
  seoWeights: {
    title: 40,
    description: 10,
    attributes: 35, // Item specifics are heavily weighted on eBay
    images: 15,
    backendKeywords: 0,
  },
  contentConstraints: [
    'No contact info in description.',
    'No external links.',
    'Active content (JavaScript) is forbidden.',
    'Never insert intent vocabulary automatically unless semantically relevant.',
  ],
  intentVocabulary: ['buy', 'purchase', 'deal', 'cheap', 'discount', 'new'],
};
