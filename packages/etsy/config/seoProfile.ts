import { SeoProfile } from '@marketrank/marketplace-core';

export const EtsySeoProfile: SeoProfile = {
  marketplace: 'etsy',
  titleRules: {
    minLength: 20,
    maxLength: 140,
    recommendation: 'Use long-tail keywords separated by commas or pipes. Lead with strongest keywords.',
  },
  descriptionRules: {
    maxLength: 10000,
    allowsHtml: false, // Pure text
    recommendation: 'First 160 characters are used for meta description. Make it engaging.',
  },
  bulletCapabilities: {
    supported: false, // Simulated via standard text bullet characters
    maxCount: 0,
    maxLength: 0,
  },
  imageRecommendations: {
    minCount: 5,
    maxCount: 10,
    requiredBackground: 'Lifestyle or aesthetically pleasing', // Etsy prefers lifestyle over pure white
  },
  identifierRequirements: {
    requiresUpc: false,
    requiresBrand: false,
    requiresMpn: false, // Handmade/vintage focus
  },
  variationRequirements: {
    supportsVariations: true,
    maxVariationThemes: 2,
  },
  tagRules: {
    supported: true,
    maxTags: 13,
    maxLengthPerTag: 20,
  },
  importantAttributes: ['Category', 'Occasion', 'Holiday', 'Primary color', 'Material'],
  seoWeights: {
    title: 35,
    description: 15, // Description weight has increased recently
    attributes: 15,
    images: 10,
    backendKeywords: 25, // Tags are massive on Etsy
  },
  contentConstraints: [
    'Title and tags should exactly match for best ranking.',
    'Avoid one-word tags.',
    'Never insert intent vocabulary automatically unless semantically relevant.',
  ],
  intentVocabulary: ['personalized', 'gift', 'recipient', 'occasion', 'style', 'material', 'handmade'],
};
