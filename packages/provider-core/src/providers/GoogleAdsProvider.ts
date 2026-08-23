/**
 * GoogleAdsKeywordProvider
 *
 * Implements Google Ads Keyword Planner via the Google Ads REST API.
 *
 * VERIFICATION: docs.google.com/google-ads/api/docs/keyword-planning/overview
 * Auth: OAuth 2.0 + Developer Token (see PROVIDER_CAPABILITIES.md §2)
 *
 * ─── SEMANTIC PRECISION RULES ───────────────────────────────────────────────
 * Per Rule 16 (DATA TRUST RULE) and Rule 11:
 *
 *  lowTopOfPageBidMicros / highTopOfPageBidMicros
 *    → Display: "Low top-of-page bid" / "High top-of-page bid"
 *    → These are NOT "exact CPC". They are estimated bid range bounds.
 *
 *  avgMonthlySearches
 *    → Google labels this "approximate". Display badge: ESTIMATED.
 *    → NEVER display as VERIFIED or exact.
 *
 *  averageCpcMicros
 *    → Only available from GenerateKeywordHistoricalMetrics, NOT from
 *      GenerateKeywordIdeas. Will be null on idea results.
 *    → Display: "Avg. CPC"
 * ─────────────────────────────────────────────────────────────────────────────
 */

import {
  ProviderResponse,
  ProviderStatus,
  ProviderStatusType,
} from '@marketrank/types';
import {
  GoogleAdsKeywordProviderInterface as IGoogleAdsKeywordProvider,
  KeywordIdeaResult,
  KeywordIdeaOptions,
  KeywordHistoricalOptions,
  KeywordCompetitionLevel,
  MonthlySearchVolume,
} from '../interfaces';

// Google Ads REST API base URL
const GOOGLE_ADS_API_BASE = 'https://googleads.googleapis.com/v18';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

// Default TTL: 4 hours (keyword data doesn't change frequently)
const CACHE_TTL_MS = 4 * 60 * 60 * 1000;

// ─── OAuth Token Cache ────────────────────────────────────────────────────────

interface AccessTokenCache {
  token: string;
  expiresAt: number;
}

// ─── Google Ads REST Response Types ──────────────────────────────────────────

/** Raw keyword idea metric from the API response */
interface RawKeywordIdeaMetric {
  avgMonthlySearches?: string; // int64 as string in JSON
  competition?: string;
  competitionIndex?: string;
  lowTopOfPageBidMicros?: string;
  highTopOfPageBidMicros?: string;
  monthlySearchVolumes?: Array<{
    year?: string;
    month?: string; // e.g. "JANUARY"
    monthlySearches?: string;
  }>;
}

interface RawKeywordHistoricalMetric {
  text?: string;
  keywordMetrics?: {
    avgMonthlySearches?: string;
    competition?: string;
    competitionIndex?: string;
    lowTopOfPageBidMicros?: string;
    highTopOfPageBidMicros?: string;
    averageCpcMicros?: string;
    monthlySearchVolumes?: Array<{
      year?: string;
      month?: string;
      monthlySearches?: string;
    }>;
  };
}

const MONTH_MAP: Record<string, number> = {
  JANUARY: 1, FEBRUARY: 2, MARCH: 3, APRIL: 4,
  MAY: 5, JUNE: 6, JULY: 7, AUGUST: 8,
  SEPTEMBER: 9, OCTOBER: 10, NOVEMBER: 11, DECEMBER: 12,
};

const VALID_COMPETITION_LEVELS = new Set<KeywordCompetitionLevel>([
  'UNSPECIFIED', 'UNKNOWN', 'LOW', 'MEDIUM', 'HIGH',
]);

// ─── Utility Helpers ──────────────────────────────────────────────────────────

function parseMicros(val: string | undefined): number | null {
  if (val === undefined || val === null || val === '') return null;
  const n = parseInt(val, 10);
  return isNaN(n) ? null : n;
}

function parseSearches(val: string | undefined): number | null {
  if (val === undefined || val === null || val === '') return null;
  const n = parseInt(val, 10);
  return isNaN(n) ? null : n;
}

function parseCompetition(val: string | undefined): KeywordCompetitionLevel {
  if (val && VALID_COMPETITION_LEVELS.has(val as KeywordCompetitionLevel)) {
    return val as KeywordCompetitionLevel;
  }
  return 'UNSPECIFIED';
}

function parseMonthlyVolumes(
  raw: Array<{ year?: string; month?: string; monthlySearches?: string }> | undefined
): MonthlySearchVolume[] {
  if (!raw || !Array.isArray(raw)) return [];
  return raw.flatMap(entry => {
    const year = parseInt(entry.year ?? '', 10);
    const month = MONTH_MAP[entry.month ?? ''] ?? null;
    const monthlySearches = parseSearches(entry.monthlySearches);
    if (!year || !month || monthlySearches === null) return [];
    return [{ year, month, monthlySearches }];
  });
}

function makeProviderResponse<T>(
  value: T,
  status: ProviderStatusType,
  cached = false,
  ttlMs = CACHE_TTL_MS,
  extra?: Record<string, any>
): ProviderResponse<T> {
  const now = new Date();
  return {
    value,
    provider: 'google-ads-keyword-planner',
    source: 'GOOGLE ADS',
    status,
    confidence: status === 'ESTIMATED' ? 0.7 : 1.0,
    fetchedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ttlMs).toISOString(),
    cached,
    metadata: extra,
  };
}

// ─── Provider Implementation ──────────────────────────────────────────────────

export class GoogleAdsKeywordProvider implements IGoogleAdsKeywordProvider {
  readonly name = 'google-ads-keyword-planner';

  private readonly developerToken: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly refreshToken: string;
  private readonly customerId: string;

  private _accessTokenCache: AccessTokenCache | null = null;

  constructor(config: {
    developerToken: string;
    clientId: string;
    clientSecret: string;
    refreshToken: string;
    /** Google Ads customer ID without dashes e.g. "1234567890" */
    customerId: string;
  }) {
    this.developerToken = config.developerToken;
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
    this.refreshToken = config.refreshToken;
    this.customerId = config.customerId.replace(/-/g, '');
  }

  // ── IProvider ──────────────────────────────────────────────────────────────

  async isAvailable(): Promise<boolean> {
    return Boolean(
      this.developerToken &&
      this.clientId &&
      this.clientSecret &&
      this.refreshToken &&
      this.customerId
    );
  }

  async testConnection(): Promise<boolean> {
    if (!(await this.isAvailable())) return false;
    try {
      await this._getAccessToken();
      return true;
    } catch {
      return false;
    }
  }

  // ── Authentication ─────────────────────────────────────────────────────────

  private async _getAccessToken(): Promise<string> {
    const now = Date.now();
    if (this._accessTokenCache && now < this._accessTokenCache.expiresAt) {
      return this._accessTokenCache.token;
    }

    const body = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      refresh_token: this.refreshToken,
      grant_type: 'refresh_token',
    });

    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`OAuth token refresh failed (${res.status}): ${detail}`);
    }

    const data = await res.json();
    const expiresIn: number = data.expires_in ?? 3600;

    this._accessTokenCache = {
      token: data.access_token,
      expiresAt: now + (expiresIn - 60) * 1000, // refresh 60s early
    };

    return this._accessTokenCache.token;
  }

  private _buildHeaders(accessToken: string): Record<string, string> {
    return {
      'Authorization': `Bearer ${accessToken}`,
      'developer-token': this.developerToken,
      'Content-Type': 'application/json',
    };
  }

  // ── generateKeywordIdeas ───────────────────────────────────────────────────

  async getKeywordIdeas(
    seedKeywords: string[],
    options: KeywordIdeaOptions = {}
  ): Promise<ProviderResponse<KeywordIdeaResult[]>> {
    if (!(await this.isAvailable())) {
      return makeProviderResponse([], ProviderStatus.UNAVAILABLE, false, 0, {
        reason: 'Google Ads credentials not configured',
      });
    }

    const accessToken = await this._getAccessToken();
    const url = `${GOOGLE_ADS_API_BASE}/customers/${this.customerId}/googleAds:generateKeywordIdeas`;

    const requestBody: Record<string, any> = {
      keywordSeed: { keywords: seedKeywords },
      includeAdultKeywords: false,
    };

    if (options.languageId) {
      requestBody.language = `languageConstants/${options.languageId}`;
    }

    if (options.geoTargetIds?.length) {
      requestBody.geoTargetConstants = options.geoTargetIds.map(
        id => `geoTargetConstants/${id}`
      );
    }

    if (options.pageSize) {
      requestBody.pageSize = options.pageSize;
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: this._buildHeaders(accessToken),
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`generateKeywordIdeas failed (${res.status}): ${detail}`);
    }

    const data = await res.json();
    const results = this._parseKeywordIdeas(data?.results ?? []);

    return makeProviderResponse(results, ProviderStatus.ESTIMATED, false, CACHE_TTL_MS, {
      seedKeywords,
      resultCount: results.length,
      // avgMonthlySearches is "approximate" per Google Ads API docs.
      // Display badge: GOOGLE ADS / ESTIMATED — never VERIFIED.
      dataNote: 'avgMonthlySearches values are approximate per Google Ads API documentation.',
    });
  }

  // ── generateKeywordHistoricalMetrics ──────────────────────────────────────

  async getHistoricalMetrics(
    keywords: string[],
    options: KeywordHistoricalOptions = {}
  ): Promise<ProviderResponse<KeywordIdeaResult[]>> {
    if (!(await this.isAvailable())) {
      return makeProviderResponse([], ProviderStatus.UNAVAILABLE, false, 0, {
        reason: 'Google Ads credentials not configured',
      });
    }

    const accessToken = await this._getAccessToken();
    const url = `${GOOGLE_ADS_API_BASE}/customers/${this.customerId}/googleAds:generateKeywordHistoricalMetrics`;

    const requestBody: Record<string, any> = {
      keywords,
    };

    if (options.languageId) {
      requestBody.language = `languageConstants/${options.languageId}`;
    }

    if (options.geoTargetIds?.length) {
      requestBody.geoTargetConstants = options.geoTargetIds.map(
        id => `geoTargetConstants/${id}`
      );
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: this._buildHeaders(accessToken),
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`generateKeywordHistoricalMetrics failed (${res.status}): ${detail}`);
    }

    const data = await res.json();
    const results = this._parseHistoricalMetrics(data?.results ?? []);

    return makeProviderResponse(results, ProviderStatus.ESTIMATED, false, CACHE_TTL_MS, {
      keywords,
      resultCount: results.length,
      // avgCpcMicros is available here (from historical metrics endpoint).
      // lowTopOfPageBidMicros / highTopOfPageBidMicros are NOT exact CPC.
      dataNote:
        'averageCpcMicros is from historical data. ' +
        'lowTopOfPageBidMicros and highTopOfPageBidMicros are estimated bid range bounds, NOT exact CPC.',
    });
  }

  // ── Response Parsers ───────────────────────────────────────────────────────

  private _parseKeywordIdeas(
    raw: Array<{ text?: string; keywordIdeaMetrics?: RawKeywordIdeaMetric }>
  ): KeywordIdeaResult[] {
    return raw.map(item => {
      const m = item.keywordIdeaMetrics ?? {};
      return {
        keyword: item.text ?? '',
        // ⚠️ "approximate" per Google Ads API docs → ESTIMATED badge
        avgMonthlySearches: parseSearches(m.avgMonthlySearches),
        monthlySearchVolumes: parseMonthlyVolumes(m.monthlySearchVolumes),
        competition: parseCompetition(m.competition),
        competitionIndex: parseMicros(m.competitionIndex),
        // ⚠️ NOT exact CPC — bid range bounds
        lowTopOfPageBidMicros: parseMicros(m.lowTopOfPageBidMicros),
        highTopOfPageBidMicros: parseMicros(m.highTopOfPageBidMicros),
        // averageCpcMicros NOT available from GenerateKeywordIdeas
        averageCpcMicros: null,
        currencyCode: 'USD',
      };
    });
  }

  private _parseHistoricalMetrics(raw: RawKeywordHistoricalMetric[]): KeywordIdeaResult[] {
    return raw.map(item => {
      const m = item.keywordMetrics ?? {};
      return {
        keyword: item.text ?? '',
        avgMonthlySearches: parseSearches(m.avgMonthlySearches),
        monthlySearchVolumes: parseMonthlyVolumes(m.monthlySearchVolumes),
        competition: parseCompetition(m.competition),
        competitionIndex: parseMicros(m.competitionIndex),
        // ⚠️ NOT exact CPC — bid range bounds
        lowTopOfPageBidMicros: parseMicros(m.lowTopOfPageBidMicros),
        highTopOfPageBidMicros: parseMicros(m.highTopOfPageBidMicros),
        // ✅ averageCpcMicros IS available from historical metrics
        averageCpcMicros: parseMicros(m.averageCpcMicros),
        currencyCode: 'USD',
      };
    });
  }

  // ── Convenience: micros → currency string ─────────────────────────────────

  /**
   * Convert a micros value to a formatted currency string.
   * Use this in UI display layers.
   * @example microsToString(2500000, 'USD') → '$2.50'
   */
  static microsToString(micros: number, currencyCode = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
    }).format(micros / 1_000_000);
  }
}
