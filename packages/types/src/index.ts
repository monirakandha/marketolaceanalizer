import { z } from 'zod';
export * from './analytics';

// ==========================================
// Rule 30 — UNIFIED LISTING MODEL
// Never fabricate missing fields.
// All optional fields default to null/undefined — not invented values.
// ==========================================

/** Data source badge for every important metric (Rule 12) */
export const DataSourceBadgeSchema = z.object({
  source: z.enum([
    'OFFICIAL_API', 'SELLER_API', 'LIVE_PAGE', 'STRUCTURED_DATA',
    'SEARCH_OBSERVATION', 'PUBLIC_SIGNAL', 'GOOGLE_ADS', 'GOOGLE_TRENDS',
    'LOCAL_ANALYSIS', 'CALCULATED', 'ESTIMATED', 'AI_SUGGESTION',
    'USER_PROVIDED', 'UNAVAILABLE',
  ]),
  timestamp: z.string().nullable().optional(),
  confidence: z.number().min(0).max(1).nullable().optional(),
});

export type DataSourceBadge = z.infer<typeof DataSourceBadgeSchema>;

/** Product identifiers (GTIN, UPC, EAN, ISBN, MPN, ASIN, model) */
export const ProductIdentifiersSchema = z.object({
  gtin: z.string().nullable().optional(),
  upc: z.string().nullable().optional(),
  ean: z.string().nullable().optional(),
  isbn: z.string().nullable().optional(),
  mpn: z.string().nullable().optional(),
  asin: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
});

export type ProductIdentifiers = z.infer<typeof ProductIdentifiersSchema>;

/** Variant option within a listing */
export const ListingVariantSchema = z.object({
  name: z.string(),
  value: z.string(),
  available: z.boolean().optional(),
  price: z.number().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  sku: z.string().nullable().optional(),
});

export type ListingVariant = z.infer<typeof ListingVariantSchema>;

/** Delivery / shipping info */
export const DeliveryInfoSchema = z.object({
  isFreeShipping: z.boolean().nullable().optional(),
  shippingPrice: z.number().nullable().optional(),
  shippingText: z.string().nullable().optional(),
  estimatedDays: z.number().nullable().optional(),
  fulfillmentType: z.string().nullable().optional(), // e.g. FBA, FBM, eBay Global Shipping
});

export type DeliveryInfo = z.infer<typeof DeliveryInfoSchema>;

/** Return policy info */
export const ReturnPolicySchema = z.object({
  accepted: z.boolean().nullable().optional(),
  daysToReturn: z.number().nullable().optional(),
  policyText: z.string().nullable().optional(),
});

export type ReturnPolicy = z.infer<typeof ReturnPolicySchema>;

export const UnifiedListingSchema = z.object({
  // ── Identity ────────────────────────────────────────────────────────────
  id: z.string().nullable().optional(),
  marketplace: z.string(),
  marketplaceRegion: z.string().nullable().optional(),
  marketplaceProductId: z.string().nullable().optional(),
  canonicalProductId: z.string().nullable().optional(),
  sellerId: z.string().nullable().optional(),
  sellerName: z.string().nullable().optional(),
  sku: z.string().nullable().optional(),

  // ── URLs ────────────────────────────────────────────────────────────────
  url: z.string().optional(),
  canonicalUrl: z.string().nullable().optional(),

  // ── Core content ────────────────────────────────────────────────────────
  title: z.string().min(1, "Title is required"),
  subtitle: z.string().nullable().optional(),
  brand: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  subcategory: z.string().nullable().optional(),
  taxonomy: z.array(z.string()).nullable().optional(),
  breadcrumbs: z.array(z.string()).nullable().optional(),

  // ── Pricing ─────────────────────────────────────────────────────────────
  price: z.number().nullable().optional(),
  salePrice: z.number().nullable().optional(),
  originalPrice: z.number().nullable().optional(),
  currency: z.string().nullable().optional(),
  shippingPrice: z.number().nullable().optional(),
  shippingText: z.string().nullable().optional(),

  // ── Condition & stock ───────────────────────────────────────────────────
  condition: z.string().nullable().optional(),
  stockStatus: z.string().nullable().optional(), // e.g. "In Stock", "Out of Stock", Schema.org availability
  /** @deprecated Use stockStatus. Kept for backward compat. */
  availability: z.string().optional(),

  // ── Description ─────────────────────────────────────────────────────────
  description: z.string().nullable().optional(),
  descriptionHtml: z.string().nullable().optional(),
  bulletPoints: z.array(z.string()).nullable().optional(),
  tags: z.array(z.string()).nullable().optional(),

  // ── Attributes ──────────────────────────────────────────────────────────
  attributes: z.record(z.string(), z.string()).nullable().optional(),
  itemSpecifics: z.record(z.string(), z.string()).nullable().optional(),
  specifications: z.record(z.string(), z.string()).nullable().optional(),

  // ── Variants ────────────────────────────────────────────────────────────
  variants: z.array(ListingVariantSchema).nullable().optional(),

  // ── Media ───────────────────────────────────────────────────────────────
  /** @deprecated Use images[]. Kept for backward compat with existing adapters. */
  imageUrl: z.string().nullable().optional(),
  images: z.array(z.string()).nullable().optional(),
  videos: z.array(z.string()).nullable().optional(),

  // ── Ratings & social proof ──────────────────────────────────────────────
  rating: z.number().nullable().optional(),
  reviewCount: z.number().nullable().optional(),
  soldCount: z.number().nullable().optional(),
  watchCount: z.number().nullable().optional(),

  // ── Fulfillment ─────────────────────────────────────────────────────────
  inventory: z.number().nullable().optional(),
  delivery: DeliveryInfoSchema.nullable().optional(),
  returnPolicy: ReturnPolicySchema.nullable().optional(),

  // ── Identifiers ─────────────────────────────────────────────────────────
  identifiers: ProductIdentifiersSchema.nullable().optional(),
  countryOfOrigin: z.string().nullable().optional(),

  // ── Marketplace signals ─────────────────────────────────────────────────
  sponsoredStatus: z.boolean().nullable().optional(),
  badges: z.array(z.string()).nullable().optional(), // e.g. "Best Seller", "Amazon's Choice"

  // ── Raw & metadata ──────────────────────────────────────────────────────
  rawMarketplaceData: z.any().nullable().optional(),
  dataSources: z.array(DataSourceBadgeSchema).nullable().optional(),

  // ── Timestamps ──────────────────────────────────────────────────────────
  createdAt: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),

  // ── Backward compat aliases ─────────────────────────────────────────────
  /** @deprecated Use sellerName */
  seller: z.string().nullable().optional(),
});

export type UnifiedListing = z.infer<typeof UnifiedListingSchema>;

// ==========================================
// Store (Marketplace store connections)
// ==========================================
export const StoreSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  name: z.string(),
  marketplace: z.enum(['amazon', 'ebay', 'walmart', 'etsy', 'aliexpress', 'alibaba']),
  marketplace_store_id: z.string().nullable(),
  is_active: z.boolean(),
  sync_status: z.string(),
  last_synced_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string()
});

export type Store = z.infer<typeof StoreSchema>;

// ==========================================
// Listing (Stored Listing)
// ==========================================
export const ListingSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  store_id: z.number().nullable(),
  marketplace: z.string(),
  marketplace_listing_id: z.string(),
  url: z.string().nullable(),
  title: z.string(),
  description: z.string().nullable(),
  price: z.number().nullable(),
  currency: z.string(),
  brand: z.string().nullable(),
  images: z.array(z.string()).nullable(),
  bullet_points: z.array(z.string()).nullable(),
  attributes: z.record(z.string(), z.string()).nullable(),
  rating: z.number().nullable(),
  review_count: z.number().nullable(),
  status: z.enum(['active', 'inactive', 'draft']),
  gtin: z.string().nullable(),
  listing_sku: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string()
});

export type Listing = z.infer<typeof ListingSchema>;

// ==========================================
// SEO Score
// ==========================================
export const SeoScoreSchema = z.object({
  id: z.number(),
  listing_id: z.number(),
  marketplace: z.string(),
  title_score: z.number(),
  description_score: z.number(),
  keyword_score: z.number(),
  image_score: z.number(),
  attribute_score: z.number(),
  overall_score: z.number(),
  created_at: z.string(),
  updated_at: z.string()
});

export type SeoScore = z.infer<typeof SeoScoreSchema>;

// ==========================================
// Analysis Finding
// ==========================================
export const AnalysisFindingSchema = z.object({
  priority: z.enum(['critical', 'high', 'medium', 'low']),
  category: z.string(),
  issue: z.string(),
  evidence: z.string(),
  why_it_matters: z.string(),
  recommended_action: z.string(),
  suggested_placement: z.string(),
  example: z.string().nullable().optional(),
  data_source: z.string(),
  confidence: z.number(),
  is_resolved: z.boolean()
});

export type AnalysisFinding = z.infer<typeof AnalysisFindingSchema>;

// ==========================================
// Analysis Result
// ==========================================
export const AnalysisResultSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  listing_id: z.number(),
  marketplace: z.string(),
  overall_score: z.number(),
  scores: z.object({
    title: z.number(),
    description: z.number(),
    keywords: z.number(),
    images: z.number(),
    attributes: z.number()
  }),
  findings: z.array(AnalysisFindingSchema),
  status: z.string(),
  created_at: z.string(),
  updated_at: z.string()
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

// ==========================================
// Ranking Signals
// ==========================================
export const ObservedRankSchema = z.object({
  query: z.string(),
  marketplace: z.string(),
  region: z.string().optional(),
  position: z.number(),
  page: z.number().optional(),
  isSponsored: z.boolean().optional(),
  timestamp: z.string()
});
export type ObservedRank = z.infer<typeof ObservedRankSchema>;

export const RankingSignalCategorySchema = z.enum([
  'Observed Ranking Keywords',
  'High-Likelihood Ranking Terms',
  'Medium-Likelihood Ranking Terms',
  'Supporting Terms',
  'Weak/Incidental Terms'
]);
export type RankingSignalCategory = z.infer<typeof RankingSignalCategorySchema>;

export const KeywordClassificationSchema = z.enum([
  'Primary', 'Secondary', 'Supporting', 'Semantic', 'Entity', 'Short Tail',
  'Long Tail', 'Buyer Intent', 'Transactional', 'Commercial', 'Informational',
  'Comparison', 'Feature', 'Benefit', 'Problem/Solution', 'Use Case',
  'Audience', 'Compatibility', 'Brand', 'Model', 'Attribute',
  'Specification', 'Seasonal', 'Question', 'Marketplace Specific',
  'Google Search', 'Competitor', 'B2B', 'B2C', 'AI Suggested',
  'Location', 'Trend'
]);

export type KeywordClassification = z.infer<typeof KeywordClassificationSchema>;

export const KeywordSchema = z.object({
  id: z.string().or(z.number()).optional(), // Supports existing DB ints or transient UUIDs
  marketplace: z.string().optional(),
  
  // Core Identifiers
  keyword: z.string(),
  normalizedKeyword: z.string(),
  types: z.array(KeywordClassificationSchema).default([]),
  intent: z.array(z.string()).default([]),
  sources: z.array(z.string()).default([]),
  wordCount: z.number(),

  // Scoring & Metrics
  relevanceScore: z.number().nullable().optional(),
  opportunityScore: z.number().nullable().optional(),
  competitionScore: z.number().nullable().optional(),
  trendScore: z.number().nullable().optional(),
  marketplaceSignal: z.number().nullable().optional(),

  // Search Data
  googleSearchVolume: z.number().nullable().optional(),
  googleCompetition: z.number().nullable().optional(),
  averageCpc: z.number().nullable().optional(),
  bidLow: z.number().nullable().optional(),
  bidHigh: z.number().nullable().optional(),

  // Competitor & Market Data
  competitorCount: z.number().nullable().optional(),
  competitorFrequency: z.number().nullable().optional(),

  // Listing Coverage
  titlePresence: z.boolean().default(false),
  titlePosition: z.number().nullable().optional(), // Rule 11
  descriptionPresence: z.boolean().default(false),
  descriptionFrequency: z.number().nullable().optional(), // Rule 11
  attributePresence: z.boolean().default(false),
  listingCoverage: z.number().nullable().optional(),
  
  // Observation (Rule 55)
  observedRanks: z.array(ObservedRankSchema).default([]),
  rankingSignal: RankingSignalCategorySchema.optional(),
  rankingSignalExplanation: z.string().optional(), // Rule 12 Explanation
  dataConfidence: z.number().nullable().optional(),

  updatedAt: z.string().optional(),
  createdAt: z.string().optional()
});

export type Keyword = z.infer<typeof KeywordSchema>;

// ==========================================
// Reverse Listing Analysis
// ==========================================
export const ReverseAnalysisResultSchema = z.object({
  seedQueries: z.array(KeywordSchema),
  relevanceTerms: z.array(KeywordSchema),
  keywordGaps: z.array(KeywordSchema),
  rankHistory: z.array(ObservedRankSchema).default([])
});
export type ReverseAnalysisResult = z.infer<typeof ReverseAnalysisResultSchema>;

// ==========================================
// Competitor Discovery (Rule 59)
// ==========================================
export const CompetitorSourceSchema = z.enum([
  'Search Page',
  'Related Products',
  'Similar Products',
  'Sponsored Listing',
  'Official API',
  'Manual URL',
  'Saved Product'
]);
export type CompetitorSource = z.infer<typeof CompetitorSourceSchema>;

export const CompetitorConfigSchema = z.object({
  maxCompetitors: z.number().min(5).max(20).default(10),
  allowedSources: z.array(CompetitorSourceSchema).default([
    'Search Page',
    'Related Products',
    'Similar Products',
    'Sponsored Listing',
    'Official API'
  ])
});
export type CompetitorConfig = z.infer<typeof CompetitorConfigSchema>;

export const DiscoveredCompetitorSchema = z.object({
  listing: UnifiedListingSchema,
  source: CompetitorSourceSchema,
  isSponsored: z.boolean().default(false),
  discoveredAt: z.string()
});
export type DiscoveredCompetitor = z.infer<typeof DiscoveredCompetitorSchema>;

// ==========================================
// Keyword Gap Analysis (Rule 61)
// ==========================================
export const KeywordGapCategorySchema = z.enum([
  'HIGH VALUE MISSING',
  'WEAKLY COVERED',
  'SHARED',
  'TARGET UNIQUE',
  'COMPETITOR UNIQUE',
  'SEMANTIC GAPS',
  'ATTRIBUTE GAPS',
  'BUYER-INTENT GAPS',
  'LONG-TAIL OPPORTUNITIES'
]);
export type KeywordGapCategory = z.infer<typeof KeywordGapCategorySchema>;

export const KeywordGapAnalysisResultSchema = z.object({
  targetId: z.string(),
  competitorIds: z.array(z.string()),
  categories: z.record(KeywordGapCategorySchema, z.array(KeywordSchema)),
  analyzedAt: z.string()
});
export type KeywordGapAnalysisResult = z.infer<typeof KeywordGapAnalysisResultSchema>;

// ==========================================
// Rule 31 — PRODUCT MASTER
// The trusted factual source for the seller's physical product.
// AI cannot silently change Product Master facts.
// Never fabricate missing fields.
// ==========================================

/** Physical dimensions of the product */
export const ProductDimensionsSchema = z.object({
  length: z.number().nullable().optional(),
  width: z.number().nullable().optional(),
  height: z.number().nullable().optional(),
  unit: z.enum(['in', 'cm', 'mm', 'm']).nullable().optional(),
});

export type ProductDimensions = z.infer<typeof ProductDimensionsSchema>;

/** Product weight */
export const ProductWeightSchema = z.object({
  value: z.number().nullable().optional(),
  unit: z.enum(['oz', 'lb', 'g', 'kg']).nullable().optional(),
});

export type ProductWeight = z.infer<typeof ProductWeightSchema>;

/** Cost structure for margin calculation */
export const ProductCostsSchema = z.object({
  productCost: z.number().nullable().optional(),
  shippingCost: z.number().nullable().optional(),
  packagingCost: z.number().nullable().optional(),
  targetMargin: z.number().nullable().optional(), // percentage, e.g. 0.30 = 30%
});

export interface ExtractedSearchResult {
  id?: string;
  position: number;
  isSponsored: boolean;
  title: string;
  price: number | null;
  currency: string;
  rating: number | null;
  reviewCount: number | null;
  seller: string | null;
  shippingText: string | null;
  url: string;
  imageUrl?: string;
}

export type ProductCosts = z.infer<typeof ProductCostsSchema>;

export const ProductMasterSchema = z.object({
  // ── Identity ────────────────────────────────────────────────────────────
  id: z.number(),
  user_id: z.number(),

  // ── Core product info ───────────────────────────────────────────────────
  name: z.string(),
  brand: z.string().nullable().optional(),
  /** @deprecated Use identifiers.model. Kept for backward compat. */
  manufacturer: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  category: z.string().nullable().optional(),

  // ── Identifiers ─────────────────────────────────────────────────────────
  sku: z.string().nullable().optional(),
  gtin: z.string().nullable().optional(),
  upc: z.string().nullable().optional(),
  ean: z.string().nullable().optional(),
  mpn: z.string().nullable().optional(),

  // ── Product details ─────────────────────────────────────────────────────
  description: z.string().nullable().optional(),
  features: z.array(z.string()).nullable().optional(),
  benefits: z.array(z.string()).nullable().optional(),

  // ── Physical attributes ─────────────────────────────────────────────────
  dimensions: ProductDimensionsSchema.nullable().optional(),
  weight: ProductWeightSchema.nullable().optional(),
  materials: z.array(z.string()).nullable().optional(),
  colors: z.array(z.string()).nullable().optional(),
  sizes: z.array(z.string()).nullable().optional(),

  // ── Technical ───────────────────────────────────────────────────────────
  compatibility: z.array(z.string()).nullable().optional(),
  specifications: z.record(z.string(), z.string()).nullable().optional(),
  packageContents: z.array(z.string()).nullable().optional(),

  // ── Origin & compliance ─────────────────────────────────────────────────
  countryOfOrigin: z.string().nullable().optional(),
  certifications: z.array(z.string()).nullable().optional(),
  warranty: z.string().nullable().optional(),

  // ── Media ───────────────────────────────────────────────────────────────
  images: z.array(z.string()).nullable().optional(),
  videos: z.array(z.string()).nullable().optional(),

  // ── Costs & margin ──────────────────────────────────────────────────────
  costs: ProductCostsSchema.nullable().optional(),

  // ── Seller notes ────────────────────────────────────────────────────────
  sellerNotes: z.string().nullable().optional(),

  // ── Timestamps ──────────────────────────────────────────────────────────
  created_at: z.string(),
  updated_at: z.string(),
});

export type ProductMaster = z.infer<typeof ProductMasterSchema>;

// ==========================================
// Rule 32 — CANONICAL PRODUCT MATCHING
// Link one product across multiple marketplaces.
// Never auto-merge products when confidence is weak.
// ==========================================

export const CanonicalMatchSignalsSchema = z.object({
  skuMatch: z.boolean(),
  gtinMatch: z.boolean(),
  upcMatch: z.boolean(),
  eanMatch: z.boolean(),
  mpnMatch: z.boolean(),
  brandMatch: z.boolean(),
  modelMatch: z.boolean(),
  titleSimilarity: z.number().min(0).max(1), // 0-1 score
  attributeSimilarity: z.number().min(0).max(1), // 0-1 score
  userConfirmed: z.boolean(), // True if manually linked
  confidenceScore: z.number().min(0).max(1), // Overall confidence
});

export type CanonicalMatchSignals = z.infer<typeof CanonicalMatchSignalsSchema>;

export const CanonicalProductListingLinkSchema = z.object({
  marketplace: z.enum(['amazon', 'ebay', 'walmart', 'etsy', 'aliexpress', 'alibaba']),
  listingId: z.string(), // The marketplace's unique ID for the listing
  url: z.string().nullable().optional(),
  signals: CanonicalMatchSignalsSchema,
  linkedAt: z.string(), // Timestamp
});

export type CanonicalProductListingLink = z.infer<typeof CanonicalProductListingLinkSchema>;

export const CanonicalProductSchema = z.object({
  id: z.string(), // Internal canonical ID
  productMasterId: z.number().nullable().optional(), // Links back to Product Master if seller owns this product
  
  // High-level normalized data for display
  name: z.string(),
  brand: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),

  // Identifiers that define this canonical entity
  gtin: z.string().nullable().optional(),
  upc: z.string().nullable().optional(),
  ean: z.string().nullable().optional(),
  mpn: z.string().nullable().optional(),

  // The actual marketplace listings mapped to this canonical product
  listings: z.array(CanonicalProductListingLinkSchema),

  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CanonicalProduct = z.infer<typeof CanonicalProductSchema>;

// ==========================================
// Provider Architecture
// ==========================================
export const ProviderStatus = {
  VERIFIED: 'VERIFIED',
  OBSERVED: 'OBSERVED',
  CALCULATED: 'CALCULATED',
  ESTIMATED: 'ESTIMATED',
  AI_SUGGESTED: 'AI_SUGGESTED',
  USER_PROVIDED: 'USER_PROVIDED',
  UNAVAILABLE: 'UNAVAILABLE'
} as const;

export type ProviderStatusType = typeof ProviderStatus[keyof typeof ProviderStatus];

export const ProviderResponseSchema = z.object({
  value: z.any(),
  provider: z.string(),
  source: z.string(),
  status: z.nativeEnum(ProviderStatus),
  confidence: z.number().optional(),
  fetchedAt: z.union([z.string(), z.date()]),
  expiresAt: z.union([z.string(), z.date()]).optional(),
  cached: z.boolean(),
  metadata: z.record(z.string(), z.any()).optional()
});

export type ProviderResponse<T = any> = Omit<z.infer<typeof ProviderResponseSchema>, 'value'> & {
  value: T;
};

// ==========================================
// Store Growth Diagnostic
// ==========================================
export const DiagnosticCategorySchema = z.enum([
  'LOW VISIBILITY',
  'WEAK SEARCH RELEVANCE',
  'LOW CLICK POTENTIAL',
  'LOW CONVERSION READINESS',
  'PRICE PROBLEM',
  'MISSING ATTRIBUTES',
  'COMPETITIVE DISADVANTAGE',
  'PRODUCT DEMAND ISSUE',
  'CONTENT QUALITY ISSUE',
  'TRUST ISSUE',
  'INSUFFICIENT DATA'
]);

export type DiagnosticCategory = z.infer<typeof DiagnosticCategorySchema>;

export const PerformanceDataSchema = z.object({
  impressions: z.number().optional(),
  pageViews: z.number().optional(),
  sales: z.number().optional(),
  conversionRate: z.number().optional(),
  ctr: z.number().optional(),
  periodDays: z.number().optional(),
});

export type PerformanceData = z.infer<typeof PerformanceDataSchema>;

// ==========================================
// DB Entities (Rule 37)
// ==========================================

export interface ProductSnapshot {
  id: string; // e.g. timestamp or uuid
  productId: string;
  timestamp: string;
  
  // Tracked fields for diffing
  price: number | null;
  seoScore: number | null;
  title: string | null;
  description: string | null;
  
  // Snapshotted arrays/objects
  rankObservations: ObservedRank[];
  competitorIds: string[];
  keywordScores: Record<string, number>;
}

export interface PriceHistoryRecord {
  id: string;
  productId: string;
  marketplace: string;
  price: number;
  timestamp: string;
}

export interface ProjectRecord {
  id: string;
  name: string;
  targetMarketplace: string;
  mainProductId: string;
  competitorIds: string[];
  keywordIds: string[];
  analysisHistoryIds: string[];
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PromptTemplateRecord {
  id: string;
  name: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface SettingsRecord {
  id: string; // e.g. "global_settings"
  theme?: string;
  defaultMarketplace?: string;
  [key: string]: any;
}

export interface DataSourceRecord {
  id: string;
  name: string;
  config: Record<string, any>;
  lastSyncedAt?: string;
}
