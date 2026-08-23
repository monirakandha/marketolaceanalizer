# Marketplace Analyzer Architecture

This document outlines the technical architecture for the Marketplace Analyzer, in accordance with the Phase 1 Foundation and Rule 78 requirements.

## A. Technical Architecture
The application is structured as a monorepo (using `pnpm` workspaces and Turborepo). 
- **Extension (apps/extension):** Built with WXT, React, and Vite, providing the background worker, side panel, and content scripts for real-time marketplace interaction.
- **Web App (apps/web):** A standalone React dashboard for cross-marketplace insights and settings management.
- **Packages (packages/*):** Shared libraries encapsulating business logic, API clients, and marketplace adapters (e.g., `amazon`, `ebay`, `walmart`, `seo-engine`, `provider-core`).

## B. Extension Permission Plan
The extension operates under a strict minimal-permission model (Manifest V3):
- `activeTab`: To analyze the currently viewed marketplace listing without requesting broad host permissions.
- `storage`: For storing local analysis data, keywords, and user settings.
- `sidePanel`: For rendering the rich B2B SaaS dashboard UI beside the listing.
- *Future*: Specific host permissions (e.g., `*://*.ebay.com/*`) only when explicitly enabled by the user for deeper integration.

## C. Data Model
Core entities are defined in `packages/types/src/index.ts`:
- `UnifiedListing`: A standardized schema for products across all marketplaces (Title, price, stock, variants, description, images).
- `ProductMaster`: The ground-truth factual representation of the user's physical product.
- `SeoScore`: Object containing the numerical score, rule breakdowns, and identified weaknesses.
- `KeywordOpportunity`: Represents a search term with associated metrics (relevance, gap, intent).

## D. Marketplace Adapter Interface
All marketplace scrapers extend `BasePageAdapter` (in `marketplace-core`).
**Core Methods:**
- `detectPageType()`
- `extractListing()`
- `extractSearchResults()`
- `extractPrice()`
- `extractReviews()`
Each marketplace package (e.g., `packages/ebay`) implements these using offline-first strategies (JSON-LD, stable attributes, structured data).

## E. SEO Scoring Design
The SEO engine evaluates listings deterministically based on marketplace-specific profiles (e.g., `AmazonSeoProfile`, `EbaySeoProfile`).
- **Scoring Weights:** Configurable weights for title relevance, keyword density, description semantic coverage, and missing attributes.
- **Rule Engine:** Runs atomic checks (e.g., `TitleLengthRule`, `MissingItemSpecificsRule`) that return a pass/fail/warn status and a deduction.

## F. Keyword Intelligence Architecture
The keyword system aggregates signals from multiple sources without relying on paid APIs:
1. **Local Expansion:** N-gram analysis of the current listing and top competitors.
2. **Marketplace Autosuggest:** (Where legally and safely accessible).
3. **Semantic Clustering:** (Future AI phase) Grouping keywords by search intent.
4. **Keyword Gap Analysis:** Comparing the user's listing vocabulary against extracted competitor listings.

## G. Directory Structure
```
d:\marketplace analyzer
├── apps/
│   ├── extension/ (WXT extension)
│   ├── web/       (Standalone dashboard)
├── packages/
│   ├── amazon/
│   ├── ebay/
│   ├── walmart/
│   ├── etsy/
│   ├── alibaba/
│   ├── aliexpress/
│   ├── provider-core/
│   ├── marketplace-core/
│   ├── seo-engine/
│   ├── shared-ui/
│   └── types/
├── docs/
└── .agents/ (Antigravity Rules & Skills)
```

## H. Development Phases
1. **Foundation (Completed):** Monorepo setup, Vite, Tailwind, extension scaffolding, provider architecture.
2. **eBay Extraction (Current):** `EbayPageAdapter` testing, offline fixtures, extraction logic.
3. **SEO Engine:** Keyword extraction, classification, scoring, and recommendations.
4. **Keyword Explorer:** N-grams, suggestions, opportunity scoring.
5. **Competitors:** Search results extraction, keyword gaps, comparisons.
6. **Pricing:** Competitor prices, statistics, profit calculator.
7. **Description + Prompt Builder:** Deterministic HTML templates and AI prompt export.
8. **Additional Marketplaces:** Amazon, Walmart, Alibaba, etc.

## I. Known Technical Limitations
- Dynamic DOM changes by marketplaces can break selectors. (Mitigation: prioritize JSON-LD and API signals).
- Execution Policy restrictions on Windows may require running scripts via `cmd.exe /c`.
- Lack of verified exact Search Volume in the free tier (Mitigation: rely on Relative Trend Index and Opportunity Scores).

## J. Security/Privacy Considerations
- **No remote code execution:** Strict CSP enforced by Manifest V3.
- **Local-first processing:** Data is stored in `chrome.storage.local`. No external backend is required for core functionality.
- **Secrets Management:** Provider settings never expose saved API keys in the UI once configured.
- **HTML Sanitization:** All extracted and generated HTML is sanitized before rendering to prevent XSS.
