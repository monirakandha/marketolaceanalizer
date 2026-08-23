export type Marketplace = 'amazon' | 'ebay' | 'walmart' | 'etsy' | 'aliexpress' | 'alibaba';

export interface SeoProfile {
  marketplace: Marketplace;
  titleRules: {
    minLength: number;
    maxLength: number;
    recommendation: string;
  };
  descriptionRules: {
    maxLength: number;
    allowsHtml: boolean;
    recommendation: string;
  };
  bulletCapabilities: {
    supported: boolean;
    maxCount: number;
    maxLength: number;
  };
  imageRecommendations: {
    minCount: number;
    maxCount: number;
    requiredBackground: string;
  };
  identifierRequirements: {
    requiresUpc: boolean;
    requiresBrand: boolean;
    requiresMpn: boolean;
  };
  variationRequirements: {
    supportsVariations: boolean;
    maxVariationThemes: number;
  };
  tagRules: {
    supported: boolean;
    maxTags: number;
    maxLengthPerTag: number;
  };
  importantAttributes: string[];
  seoWeights: {
    title: number;
    description: number;
    attributes: number;
    images: number;
    backendKeywords: number;
  };
  intentVocabulary?: string[];
  contentConstraints: string[];
}

export interface ExtractionDebugInfo {
  adapterName: string;
  matchedSelectors: string[];
  missingElements: string[];
  extractionStatus: 'SUCCESS' | 'PARTIAL' | 'FAILED';
  structuredData: any[];
  errors: string[];
}
