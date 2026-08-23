import { ProviderResponse } from '@marketrank/types';

export interface IProvider {
  name: string;
  isAvailable(): Promise<boolean>;
  testConnection(): Promise<boolean>;
}
export interface SellerConnectorCapabilities {
  readListings: boolean;
  readProducts: boolean;
  readInventory: boolean;
  readPrices: boolean;
  readOrders: boolean;
  readAnalytics: boolean;
  readAdvertising: boolean;
  listingQuality: boolean;
  writeListings: boolean;
}

export interface SellerConnectorStatus {
  connected: boolean;
  authValid: boolean;
  capabilities: SellerConnectorCapabilities;
}

/** Lightweight result type for seller connector sync operations (Rule 24). */
export interface SellerSyncResult<T> {
  success: boolean;
  data: T;
  error?: { code: string; message: string };
}

export interface MarketplaceSellerProvider extends IProvider {
  getCapabilities(): Promise<SellerConnectorStatus>;
  syncListings(storeId: string): Promise<SellerSyncResult<any[]>>;
  syncInventory(storeId: string): Promise<SellerSyncResult<any[]>>;
}

export interface MarketplaceResearchProvider extends IProvider {
  searchListings(query: string, options?: any): Promise<ProviderResponse<any[]>>;
  getListingDetails(listingId: string): Promise<ProviderResponse<any>>;
}

export interface KeywordProvider extends IProvider {
  getSuggestions(keyword: string, options?: any): Promise<ProviderResponse<string[]>>;
  getRelatedKeywords(keyword: string, options?: any): Promise<ProviderResponse<string[]>>;
}

export interface SearchVolumeProvider extends IProvider {
  getSearchVolume(keyword: string, options?: any): Promise<ProviderResponse<number>>;
  getBulkSearchVolume(keywords: string[], options?: any): Promise<ProviderResponse<Record<string, number>>>;
}

export interface TrendProvider extends IProvider {
  getTrendData(keyword: string, options?: any): Promise<ProviderResponse<any[]>>;
}

export interface AIProvider extends IProvider {
  generateText(prompt: string, options?: any): Promise<ProviderResponse<string>>;
  analyzeImage(imageUrl: string, prompt: string, options?: any): Promise<ProviderResponse<string>>;
}

export interface CompetitorProvider extends IProvider {
  findCompetitors(listingId: string, options?: any): Promise<ProviderResponse<any[]>>;
  trackCompetitor(competitorId: string, options?: any): Promise<ProviderResponse<boolean>>;
}

export interface PricingProvider extends IProvider {
  getPricingStrategy(listingId: string, options?: any): Promise<ProviderResponse<any>>;
  getHistoricalPrices(listingId: string, options?: any): Promise<ProviderResponse<any[]>>;
}

export interface RankObservationProvider extends IProvider {
  observeRank(keyword: string, listingId: string, options?: any): Promise<ProviderResponse<number>>;
}

export interface ListingQualityProvider extends IProvider {
  evaluateQuality(listingData: any, options?: any): Promise<ProviderResponse<any>>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Google Ads Keyword Planner — Precise Semantic Types
// Naming strictly follows Google Ads API field semantics. Do NOT rename:
//   lowTopOfPageBidMicros / highTopOfPageBidMicros  → these are NOT exact CPC.
//   avgMonthlySearches                               → "approximate" per Google docs.
// ─────────────────────────────────────────────────────────────────────────────

/** Competition level as returned by KeywordPlanIdeaService */
export type KeywordCompetitionLevel = 'UNSPECIFIED' | 'UNKNOWN' | 'LOW' | 'MEDIUM' | 'HIGH';

/** Monthly search volume breakdown for a single month */
export interface MonthlySearchVolume {
  /** Calendar year (e.g. 2024) */
  year: number;
  /** Calendar month 1–12 */
  month: number;
  /**
   * Monthly search count for that period.
   * Per Google Ads API docs this is an APPROXIMATE value.
   * Display badge: GOOGLE ADS / ESTIMATED
   */
  monthlySearches: number;
}

/**
 * A single keyword idea result from KeywordPlanIdeaService.
 * Field names exactly mirror the Google Ads API response schema.
 * Never rename fields to sound more precise than the API definition.
 */
export interface KeywordIdeaResult {
  /** The keyword text */
  keyword: string;

  /**
   * Approximate average monthly searches over the trailing 12 months.
   * SOURCE: keywordIdeaMetrics.avgMonthlySearches
   * IMPORTANT: Google labels this "approximate" — display as ESTIMATED, not VERIFIED.
   * null when Google returns no data (e.g. very low volume, not enough data).
   */
  avgMonthlySearches: number | null;

  /**
   * Month-by-month historical search volume breakdown.
   * SOURCE: keywordIdeaMetrics.monthlySearchVolumes[]
   * Each entry is APPROXIMATE per Google docs.
   */
  monthlySearchVolumes: MonthlySearchVolume[];

  /**
   * Competition level (categorical).
   * SOURCE: keywordIdeaMetrics.competition
   * Values: LOW | MEDIUM | HIGH | UNSPECIFIED | UNKNOWN
   */
  competition: KeywordCompetitionLevel;

  /**
   * Numeric competition index 0–100.
   * SOURCE: keywordIdeaMetrics.competitionIndex
   * null when not returned.
   */
  competitionIndex: number | null;

  /**
   * LOW top-of-page bid estimate in micros (divide by 1,000,000 for currency).
   * SOURCE: keywordIdeaMetrics.lowTopOfPageBidMicros
   * ⚠️ THIS IS NOT EXACT CPC. It is an estimated bid range lower bound.
   * Display label MUST be: "Low top-of-page bid"
   */
  lowTopOfPageBidMicros: number | null;

  /**
   * HIGH top-of-page bid estimate in micros (divide by 1,000,000 for currency).
   * SOURCE: keywordIdeaMetrics.highTopOfPageBidMicros
   * ⚠️ THIS IS NOT EXACT CPC. It is an estimated bid range upper bound.
   * Display label MUST be: "High top-of-page bid"
   */
  highTopOfPageBidMicros: number | null;

  /**
   * Average CPC in micros — only returned by GenerateKeywordHistoricalMetrics,
   * NOT by GenerateKeywordIdeas. Will be null for idea results.
   * SOURCE: keywordMetrics.averageCpcMicros
   * Display label MUST be: "Avg. CPC"
   */
  averageCpcMicros: number | null;

  /** Currency code for all micros values (e.g. "USD") */
  currencyCode: string;
}

/** Options for keyword idea requests */
export interface KeywordIdeaOptions {
  /** BCP-47 language criterion resource name e.g. "languageConstants/1000" for English */
  languageId?: string;
  /** Geo target criterion resource names e.g. ["geoTargetConstants/2840"] for US */
  geoTargetIds?: string[];
  /** Max results to return (default 100, max 10000 per page) */
  pageSize?: number;
}

/** Options for historical metrics requests */
export interface KeywordHistoricalOptions {
  languageId?: string;
  geoTargetIds?: string[];
}

/** Full Google Ads Keyword Planner provider interface */
export interface GoogleAdsKeywordProviderInterface extends IProvider {
  /**
   * Generate keyword ideas using KeywordPlanIdeaService.GenerateKeywordIdeas.
   * Returns keyword suggestions with approximate volume + bid data.
   */
  getKeywordIdeas(
    seedKeywords: string[],
    options?: KeywordIdeaOptions
  ): Promise<ProviderResponse<KeywordIdeaResult[]>>;

  /**
   * Retrieve historical metrics for known keywords using
   * KeywordPlanIdeaService.GenerateKeywordHistoricalMetrics.
   * Returns avg monthly searches + competition + bid range + avg CPC.
   */
  getHistoricalMetrics(
    keywords: string[],
    options?: KeywordHistoricalOptions
  ): Promise<ProviderResponse<KeywordIdeaResult[]>>;
}
