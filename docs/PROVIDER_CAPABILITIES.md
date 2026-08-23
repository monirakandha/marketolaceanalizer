# Provider Capabilities Reference

> **Rule 15 — OFFICIAL DOCUMENTATION VERIFICATION**
> All entries here were verified against official provider documentation.
> Never trust project prompt examples as a substitute for current API docs.
> Re-verify before any new integration work.
>
> **Last Updated:** 2026-08-11

---

## Legend

| Symbol | Meaning |
|--------|---------|
| ✅ | Generally Available |
| ⚠️ | Limited / Gated / Requires Approval |
| ❌ | Unavailable / Deprecated |
| ❓ | Unverified — must re-check before implementing |

---

## 1. Gemini AI

| Field | Value |
|-------|-------|
| **Official Docs** | https://ai.google.dev/gemini-api/docs |
| **Current API Version** | Gemini API (v1beta / v1) |
| **Authentication** | Authorization Key (bound to Google Cloud Service Account) — **Standard unrestricted API keys deprecated September 2026** |
| **Recommended Auth** | OAuth 2.0 / Application Default Credentials for production |
| **Rate Limits (Free Tier)** | RPM, TPM, RPD vary by model; visible in Google AI Studio |
| **Rate Limit Tiers** | Free → Tier 1 (billing enabled) → Tier 2 ($250 spend) → Tier 3 ($1,000 spend) |
| **Quota Errors** | `429 RESOURCE_EXHAUSTED` = rate limit; `503 UNAVAILABLE` = capacity |
| **Seller Approval Required** | No — but billing account required for Tier 1+ |
| **Generally Available** | ✅ (Free tier + paid tiers) |
| **MarketRank Usage** | AI listing rewriting, title optimization, SEO suggestions |

> ⚠️ **IMPORTANT:** Migrate from standard API keys to Authorization Keys before September 2026. Vertex AI Agent Platform requires OAuth only — API keys not supported there.

---

## 2. Google Ads — Keyword Planner

| Field | Value |
|-------|-------|
| **Official Docs** | https://developers.google.com/google-ads/api/docs |
| **Current API Version** | Google Ads API v18+ (check blog for current version) |
| **Authentication** | OAuth 2.0 (Client ID + Client Secret + Refresh Token) + Developer Token |
| **Required Credentials** | Developer Token, OAuth Client ID, OAuth Client Secret, Refresh Token, Customer ID (MCC) |
| **Key Services** | `KeywordPlanIdeaService.GenerateKeywordIdeas`, `GenerateKeywordHistoricalMetrics`, `GenerateKeywordForecastMetrics` |
| **Rate Limits** | Keyword Planning endpoints are more restrictive than standard APIs; cache results aggressively |
| **Access Tiers** | Explorer (instant, no review) → Basic → Standard |
| **Eligibility** | Requires Google Ads Manager Account (MCC); active ad spend needed for precise volume data |
| **Ad Spend Caveat** | Accounts with no active campaigns may receive ranged data (e.g. "1K–10K") not exact volumes |
| **Seller Approval Required** | No formal approval — but MCC + active spend is a practical requirement for full data |
| **Generally Available** | ✅ |
| **MarketRank Usage** | Keyword search volume, CPC estimates, competition levels |

> ⚠️ **DATA TRUST NOTE:** Search volume from this API must be displayed as `GOOGLE ADS` badge. Ranged data must be displayed as `ESTIMATED` not `VERIFIED`.

---

## 3. Google Trends

| Field | Value |
|-------|-------|
| **Official Docs** | No official public API |
| **Official API Status** | Limited application-gated alpha (July 2025) — **NOT publicly available as of August 2026** |
| **Unofficial Library (Pytrends)** | Archived / unmaintained as of April 2025 — **NOT recommended for production** |
| **Authentication** | None (public page scraping) — subject to aggressive bot detection |
| **Rate Limits** | Aggressive — HTTP 429 triggered at low volumes |
| **Data Reliability Warning** | Google may serve altered data to detected bots |
| **Seller Approval Required** | N/A |
| **Generally Available** | ❌ No official public API |
| **MarketRank Usage** | Trend direction signals only — display as `SEARCH OBSERVATION` or `UNAVAILABLE` |

> ⚠️ **ACTION REQUIRED:** Do NOT implement Google Trends as a reliable data source. Any trend data from this source must be marked `SEARCH OBSERVATION` with low confidence. The previous `ProviderSettings.tsx` default of `CONNECTED` for Google Trends is **misleading** — change default status to `UNAVAILABLE`.

---

## 4. Amazon — SP-API

| Field | Value |
|-------|-------|
| **Official Docs** | https://developer-docs.amazon.com/sp-api |
| **Current API** | Selling Partner API (SP-API) |
| **Authentication** | Login with Amazon (LWA) — OAuth 2.0; Refresh Token → Access Token |
| **Restricted Data** | PII access requires Restricted Data Token (RDT) via Tokens API |
| **Required Credentials** | LWA Client ID, LWA Client Secret, Refresh Token, Marketplace ID |
| **Rate Limits** | Token bucket algorithm; RPM + Burst defined per operation in API reference |
| **Developer Approval** | Requires Professional Selling Account; restricted data apps undergo security assessment |
| **Fee Structure (2026)** | Annual subscription fee + monthly usage fee based on GET call volume — **NEW as of early 2026** |
| **Best Practices** | Use Notifications (SQS) instead of polling; use Reports/Data Kiosk for bulk data |
| **Seller Approval Required** | ✅ Yes — Professional Selling account required |
| **Generally Available** | ✅ (with approved seller account) |
| **MarketRank Usage** | Listing sync, inventory, order data — `SELLER API` badge |

> ⚠️ **COST WARNING:** Amazon now charges annual developer subscription + per-GET fees. Implement aggressive caching to minimize costs.

---

## 5. eBay Developer API

| Field | Value |
|-------|-------|
| **Official Docs** | https://developer.ebay.com/ |
| **Current APIs** | RESTful APIs (Buy, Sell, Commerce, Developer) + legacy Trading API |
| **Authentication** | OAuth 2.0 (Authorization Code Grant + Client Credentials Grant) |
| **Required Credentials** | App ID (Client ID), Cert ID (Client Secret), RuName (Redirect URI) |
| **Rate Limits** | Default 5,000 API calls/day; Media API: 50 req/5 sec; varies by API |
| **Rate Limit Monitoring** | Developer Analytics API (`getRateLimits`, `getUserRateLimits`) |
| **Rate Limit Increase** | Submit Application Growth Check via support portal |
| **Restricted APIs** | Some Buy API / notification scopes require Application Growth Check approval |
| **Scopes** | Per-method; defined in each API endpoint reference page |
| **Seller Approval Required** | No formal seller approval — but some restricted scopes need review |
| **Generally Available** | ✅ |
| **MarketRank Usage** | Listing management, market research — `SELLER API` badge |

> ℹ️ Legacy Trading API (Auth'n'Auth) still available for existing apps but OAuth is recommended.

---

## 6. Walmart Marketplace API

| Field | Value |
|-------|-------|
| **Official Docs** | https://developer.walmart.com |
| **Authentication** | OAuth 2.0 — Client ID + Client Secret → access token (15 min TTL) |
| **Deprecated Auth** | Digital signature method deprecated; **delegated access key creation retired July 30, 2026** |
| **Required Credentials** | Client ID, Client Secret (from Developer Portal) |
| **Scopes** | Items, Orders, Inventory, Pricing & Promotions, Returns, Account Profile/Analytics |
| **Rate Limits (Feed/Bulk)** | Items: 10 req/hour (25MB); Prices: 10 req/hour (10MB); Inventory: 10 req/hour (5MB); Promotions: 6/day (10MB) |
| **Rate Limit Errors** | HTTP 429 (seller-level enforcement) |
| **Eligibility** | Must be approved Walmart Marketplace seller or Solution Provider |
| **Seller Approval Required** | ✅ Yes — must have active Walmart seller account |
| **Generally Available** | ✅ (for approved sellers) |
| **MarketRank Usage** | Listing sync, pricing, inventory — `SELLER API` badge |

> ⚠️ Use batch/feed APIs for bulk operations. Non-feed endpoints are heavily throttled and reserved for exceptional use only.

---

## 7. Etsy Open API v3

| Field | Value |
|-------|-------|
| **Official Docs** | https://developer.etsy.com/ |
| **Current API Version** | Open API v3 (current standard) |
| **Authentication** | API Key (`x-api-key` header: `keystring:shared_secret`) + OAuth 2.0 for user data/writes |
| **Authorization URL** | `https://www.etsy.com/oauth/connect` |
| **Token URL** | `https://openapi.etsy.com/v3/public/oauth/token` |
| **Required Credentials** | API Keystring, Shared Secret, OAuth Access Token |
| **Key Read Scopes** | `shops_r`, `listings_r`, `transactions_r`, `email_r`, `address_r` |
| **Key Write Scopes** | `shops_w`, `listings_w`, `transactions_w` |
| **Rate Limits** | Sliding window (QPS + QPD at API key level); headers: `x-limit-per-second`, `x-remaining-today` |
| **Seller App Approval** | Fast (minutes) for own-shop tools if active shop in good standing |
| **Commercial Access** | Requires additional review for multi-seller tools |
| **Seller Approval Required** | ⚠️ Active Etsy shop required for Seller App; Commercial Access needs formal review |
| **Generally Available** | ✅ |
| **MarketRank Usage** | Shop & listing management — `SELLER API` badge |

---

## 8. AliExpress Open Platform

| Field | Value |
|-------|-------|
| **Official Docs** | https://open.aliexpress.com/ (requires login) |
| **Authentication** | OAuth 2.0 — Authorization Code flow; `app_key` + `app_secret` to sign requests |
| **Required Credentials** | App Key, App Secret, Access Token |
| **Eligibility** | Active AliExpress seller account (regions: China, Russia, Spain, Italy, Turkey, France); KYC required |
| **App Approval** | Manual review (1–2 business days) — NOT instant |
| **Rate Limits** | Daily quota per AppKey; resets at 24:00 GMT+8; per-endpoint limits for high-traffic APIs |
| **Quota Monitoring** | Developer Console; can apply for increase at 70% usage |
| **API Domains** | Product Management, Order & Transaction, Logistics & Freight, Affiliate & Dropshipping |
| **Seller Approval Required** | ✅ Yes — verified seller account + manual app review |
| **Generally Available** | ⚠️ Restricted to approved sellers in specific regions |
| **MarketRank Usage** | Product listing sync — `SELLER API` badge |

> ⚠️ No public access. Must not be shown as `CONNECTED` without explicit app approval from AliExpress.

---

## 9. Alibaba.com Open Platform (ISMP)

| Field | Value |
|-------|-------|
| **Official Docs** | https://developer.alibaba.com/ |
| **Authentication** | OAuth 2.0 (Authorization Code flow) + request signature using App Secret |
| **Required Credentials** | App Key, App Secret, Access Token |
| **Eligibility** | Verified Alibaba.com seller or authorized partner; Gold Supplier status may extend access |
| **App Approval** | Developer account + application creation required; scope permissions selected in console |
| **Rate Limits** | Dynamic/tier-based; per-endpoint and application-level aggregation; no single global published limit |
| **Quota Monitoring** | App Console; contact support for quota increases |
| **API Domains** | Product management, order sync, inquiry management |
| **Seller Approval Required** | ✅ Yes — verified seller or partner required |
| **Generally Available** | ⚠️ Restricted to verified sellers/partners; some docs in Chinese |
| **MarketRank Usage** | Product listing sync — `SELLER API` badge |

---

## Verification Actions Required

> These findings from initial research should be confirmed before implementing each provider integration.

| Provider | Action |
|----------|--------|
| **Gemini** | Migrate to Authorization Keys before September 2026 deadline |
| **Google Ads** | Verify current API version (v18+) in changelog; confirm MCC setup required |
| **Google Trends** | Default status → `UNAVAILABLE`. Do NOT ship as `CONNECTED`. Any data: `SEARCH OBSERVATION` badge |
| **Amazon SP-API** | Confirm developer fee structure for target deployment environment; use SQS notifications |
| **eBay** | Confirm scope list per required endpoint before OAuth registration |
| **Walmart** | Confirm seller is approved on Walmart Marketplace before enabling integration |
| **Etsy** | Determine if Seller App or Commercial Access is needed; scope list per endpoint |
| **AliExpress** | Confirm seller region eligibility; allow 1–2 days for app approval |
| **Alibaba.com** | Confirm Gold Supplier status if needed; some docs may require translation |
