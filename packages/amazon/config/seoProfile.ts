import { SeoProfile } from '@marketrank/marketplace-core';

export const AmazonSeoProfile: SeoProfile = {
  marketplace: 'amazon',
  titleRules: {
    minLength: 50,
    maxLength: 200,
    recommendation: 'Include Brand, Product Line, Key Feature, Material, Product Type, Color/Size.',
  },
  descriptionRules: {
    maxLength: 2000,
    allowsHtml: true, // A+ content or basic HTML like <br>, <b>
    recommendation: 'Tell your brand story and expand on key features not covered in bullet points.',
  },
  bulletCapabilities: {
    supported: true,
    maxCount: 5,
    maxLength: 500, // bytes
  },
  imageRecommendations: {
    minCount: 6,
    maxCount: 9,
    requiredBackground: 'Pure White (RGB 255,255,255)',
  },
  identifierRequirements: {
    requiresUpc: true,
    requiresBrand: true,
    requiresMpn: false,
  },
  variationRequirements: {
    supportsVariations: true,
    maxVariationThemes: 2, // e.g. SizeName-ColorName
  },
  tagRules: {
    supported: true, // Backend Search Terms
    maxTags: 250, // bytes total, not strict tag count
    maxLengthPerTag: 250,
  },
  importantAttributes: ['Brand', 'Item Type Keyword', 'Material', 'Color', 'Size'],
  seoWeights: {
    title: 35,
    description: 10,
    attributes: 20,
    images: 15,
    backendKeywords: 20,
  },
  contentConstraints: [
    'No promotional language (e.g., "Free Shipping", "Best Seller").',
    'No ASCII art or excessive punctuation.',
    'Do not include company specific info in title.',
    'Never insert intent vocabulary automatically unless semantically relevant.',
  ],
  intentVocabulary: ['buy', 'purchase', 'deal', 'cheap', 'discount', 'new'],
};
