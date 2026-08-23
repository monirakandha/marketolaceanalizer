import { SeoProfile } from '@marketrank/marketplace-core';

export const AlibabaSeoProfile: SeoProfile = {
  marketplace: 'alibaba',
  titleRules: {
    minLength: 20,
    maxLength: 128,
    recommendation: 'Include keyword, product type, and application/use case.',
  },
  descriptionRules: {
    maxLength: 50000,
    allowsHtml: true,
    recommendation: 'Focus on company capabilities, MOQ, lead time, and certifications.',
  },
  bulletCapabilities: {
    supported: false, // HTML in details page
    maxCount: 0,
    maxLength: 0,
  },
  imageRecommendations: {
    minCount: 5,
    maxCount: 6,
    requiredBackground: 'Professional, showing scale and packaging', // B2B focus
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
    supported: true,
    maxTags: 3, // Product keywords
    maxLengthPerTag: 50,
  },
  importantAttributes: ['MOQ', 'Lead Time', 'Customization', 'Certification', 'FOB Price'],
  seoWeights: {
    title: 30,
    description: 20,
    attributes: 30, // Trust and B2B metrics heavily impact ranking
    images: 10,
    backendKeywords: 10,
  },
  contentConstraints: [
    'Must be transparent about supply capacity.',
    'Factory and production line imagery is required for top tier trust.',
    'Never insert intent vocabulary automatically unless semantically relevant.',
  ],
  intentVocabulary: ['wholesale', 'manufacturer', 'supplier', 'OEM', 'ODM', 'bulk', 'MOQ', 'factory', 'custom', 'private label', 'commercial'],
};
