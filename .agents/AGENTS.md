# Marketplace Analyzer Rules

## 9. FREE-FIRST PRODUCT RULE

The product must work without any paid service.

**Create/Enforce:**
`FREE_DEVELOPMENT_MODE=true`

**When enabled, do NOT require:**
- paid SEO API
- paid SERP API
- paid scraping API
- paid keyword database
- paid proxy
- paid AI
- paid vector database
- paid hosting
- paid analytics provider

**Use:**
- marketplace seller-authorized APIs where available
- official free/free-tier APIs
- current marketplace DOM
- JSON-LD
- embedded structured data
- marketplace search pages
- local NLP
- local statistical analysis
- seller-entered information
- optional Gemini free-tier access
- Google Ads data when configured

**Note:** MarketRank must remain useful when no AI provider exists.

## 11. DATA TRUST RULE

This is ABSOLUTE. Accuracy and trust are more important than making the dashboard appear impressive.

**Never fabricate:**
- search volume
- CPC
- marketplace rank
- traffic
- conversion rate
- sales
- revenue
- competitor sales
- ranking factor information
- trend data
- marketplace competition
- seller statistics

**Display conventions:**
- If unavailable: display `UNAVAILABLE`
- If estimated: display `ESTIMATED`
- If observed: display `OBSERVED`
- If provided by official seller API: display `SELLER API`

## 12. DATA SOURCE BADGES

Every important metric should contain a visible source badge.

**Support:**
- OFFICIAL API
- SELLER API
- LIVE PAGE
- STRUCTURED DATA
- SEARCH OBSERVATION
- PUBLIC SIGNAL
- GOOGLE ADS
- GOOGLE TRENDS
- LOCAL ANALYSIS
- CALCULATED
- ESTIMATED
- AI SUGGESTION
- USER PROVIDED
- UNAVAILABLE

**Include:**
- source
- timestamp
- confidence

## 13. PROVIDER MANAGER

Providers must fail independently.

**Responsibilities:**
- detectAvailableProviders()
- testConnection()
- routeRequest()
- handleQuota()
- handleFailure()
- cacheResponse()
- deduplicateRequests()
- fallback()

**Example:**
- Gemini unavailable must NOT break SEO scoring.
- Google Ads unavailable must NOT break keyword discovery.
- Amazon API unavailable must NOT break Amazon page analysis.

## 14. PROVIDER SETTINGS

**Settings → Data Providers** must display a card for each provider.

**Supported Providers:**
- Google Ads, Gemini, Google Trends
- Amazon, eBay, Walmart, Etsy, AliExpress, Alibaba.com

**Each card displays one of:**
- CONNECTED
- NOT CONFIGURED
- AUTHORIZATION REQUIRED
- RATE LIMITED
- QUOTA EXHAUSTED
- ERROR
- DISABLED
- UNAVAILABLE

**Controls per card:**
- Connect, Disconnect, Test Connection, Refresh, Configure

**Security rule:** Never reveal saved secrets after configuration. Inputs must always render empty when a secret is already saved.

## 15. OFFICIAL DOCUMENTATION VERIFICATION RULE

Marketplace APIs change. Before implementing ANY external API integration, verify from official current developer documentation:

**Verify:**
- Current API name and version
- Authentication method and credentials required
- OAuth scopes required
- Endpoint URLs
- Rate limits (RPM, RPD, burst)
- Eligibility requirements (seller account, approval, spend)
- Marketplace support
- General availability (GA vs. alpha/beta/deprecated)
- Whether seller approval or manual review is required

**Record findings in:** `docs/PROVIDER_CAPABILITIES.md`

**Do NOT blindly trust API examples written in project prompts.**

Official current documentation is the source of truth.

If documentation conflicts with this prompt: use the official current API behavior while preserving the product intent.

## 18. GOOGLE ADS FALLBACK

If Google Ads API is unavailable:

Continue using:

- listing keywords
- competitor vocabulary
- marketplace search-result vocabulary
- product attributes
- category terminology
- n-grams
- local keyword expansion
- buyer-intent modifiers
- semantic matching

Display:

Google Search Volume:
UNAVAILABLE

Never invent values.

## 19. GOOGLE TRENDS

Create:

GoogleTrendsProvider

Treat this provider as OPTIONAL.

At implementation time verify whether official API access is publicly available or requires limited/alpha access.

When legitimate official access exists, support available:

interest data
historical trends
seasonal changes
geographic differences
related/rising terms where supported

Never convert trend values into fake monthly-search volume.

Trend information and Google Ads search-volume information must remain separate.

## 20. GEMINI AI

Create:

GeminiProvider

AI must remain optional.

Do not permanently hard-code one model.

Create:

AIModelRegistry

At runtime/configuration time allow a currently available Gemini model.

The provider should support free-tier use when currently available and configured.

AI failures must automatically fall back to LOCAL MODE.

## 21. GEMINI REQUEST USE

Use AI only where reasoning improves the product.

Good Gemini use cases:

semantic clustering
search-intent classification
competitor explanation
keyword prioritization explanation
title drafts
bullet rewriting
description rewriting
FAQ generation
marketplace-specific copy
cross-marketplace content adaptation
SEO action explanations
AEO recommendations
GEO recommendations

Do NOT waste AI requests on:

arithmetic
averages
sorting
keyword counts
duplicate detection
simple rule checks

Use deterministic code for those.

## 22. AI REQUEST OPTIMIZATION

Before any AI call:

normalize input
remove duplicate content
remove irrelevant page text
send structured context
hash request
check cache
check quota
send only if necessary

Cache AI output until relevant listing inputs change.

## 23. AI FACTUAL SAFETY

AI must never invent:

materials
dimensions
weights
certifications
warranties
compatibility
package contents
origin
technical specifications
health claims
legal claims
performance claims
seller guarantees

If required information is unknown:

use:

[PRODUCT INFORMATION REQUIRED]

Never create fake facts merely to produce attractive SEO copy.

## 24. MARKETPLACE SELLER CONNECTORS

Create:

AmazonSellerConnector
EbaySellerConnector
WalmartSellerConnector
EtsySellerConnector
AliExpressSellerConnector
AlibabaSellerConnector

Each connector should detect capabilities dynamically.

Conceptual capability object:

{
  connected,
  authValid,
  capabilities: {
    readListings,
    readProducts,
    readInventory,
    readPrices,
    readOrders,
    readAnalytics,
    readAdvertising,
    listingQuality,
    writeListings
  }
}

Do not claim functionality that authorization does not provide.

## 25. READ-FIRST API POLICY

Initial integrations must be READ-FIRST.

Do not automatically modify live marketplace listings.

When optimization is generated:

show:

ORIGINAL

PROPOSED

DIFFERENCE

VALIDATION

SCORE CHANGE

Before future listing-write functionality is added.

Any live write must require explicit seller action.

## 26. BROWSER MARKETPLACE ADAPTERS

Create:

AmazonPageAdapter
EbayPageAdapter
WalmartPageAdapter
EtsyPageAdapter
AliExpressPageAdapter
AlibabaPageAdapter

Shared interface:

detectMarketplace()
detectPageType()
extractListing()
extractSearchResults()
extractSeller()
extractPrice()
extractReviews()
extractImages()
extractVariants()
extractShipping()
extractBreadcrumbs()
extractStructuredData()
extractVisibleText()
extractAttributes()
extractRelatedProducts()
extractSponsoredStatus()

Never create one giant scraping script.

## 27. EXTRACTION PRIORITY

For every marketplace field prefer:

official API when authorized
JSON-LD
embedded structured state
semantic HTML
stable data attributes
marketplace selectors
visible-text parsing

Avoid fragile generated class names.

Keep selectors isolated inside marketplace packages.

## 28. PAGE TYPES

Detect:

PRODUCT
SEARCH_RESULTS
CATEGORY
SELLER_STORE
UNKNOWN

Create page-specific actions.

Product page:

Analyze Listing

Search page:

Analyze Market

Seller/store page:

Store Snapshot when possible

Unknown:

Show unsupported-state diagnostics.

## 29. DYNAMIC PAGE SUPPORT

Handle:

SPA navigation
pushState
replaceState
popstate
MutationObserver
lazy loading
virtualized content where practical

Debounce extraction.

Never continuously rescan the full page.

## 30. UNIFIED LISTING MODEL

Create:

UnifiedListing

Include appropriate fields:

id, marketplace, marketplaceRegion, marketplaceProductId, canonicalProductId,
sellerId, sellerName, sku, url, canonicalUrl, title, subtitle, brand,
category, subcategory, taxonomy, breadcrumbs, price, salePrice, originalPrice,
currency, shippingPrice, shippingText, condition, stockStatus, description,
descriptionHtml, bulletPoints, tags, attributes, itemSpecifics, specifications,
variants, images, videos, rating, reviewCount, soldCount, watchCount,
inventory, delivery, returnPolicy, identifiers (GTIN, UPC, EAN, ISBN, MPN, ASIN, model),
countryOfOrigin, sponsoredStatus, badges, rawMarketplaceData, dataSources,
createdAt, updatedAt

Never fabricate missing fields.

## 31. PRODUCT MASTER

Create a major entity:

Product Master

Product Master contains factual information about the seller's physical product.

Fields:

Product name, Brand, Model, SKU, GTIN, UPC, EAN, MPN, Category,
Features, Benefits, Dimensions, Weight, Materials, Colors, Sizes,
Compatibility, Specifications, Package contents, Country of origin,
Certifications, Warranty, Images, Videos, Product cost, Shipping cost,
Packaging cost, Target margin, Seller notes

Product Master becomes the trusted factual source.

AI cannot silently change Product Master facts.

## 32. CANONICAL PRODUCT MATCHING

One product may have listings across multiple marketplaces.

Create:

CanonicalProduct

Link:

Amazon listing
eBay listing
Walmart listing
Etsy listing
AliExpress listing
Alibaba listing

Matching signals:

SKU
GTIN
UPC
EAN
MPN
Brand
Model
title similarity
attribute similarity
user confirmation

Never auto-merge products when confidence is weak.

## 33. CONNECTED STORES DASHBOARD

Create:

CONNECTED STORES

Cards:

Amazon
eBay
Walmart
Etsy
AliExpress
Alibaba

Show:

Connection state
Store/seller name
Region
Listings imported
Last sync
Capabilities
Authorization health
Sync Now
Reconnect
Disconnect

## 34. MARKETRANK COMMAND CENTER

Build a dashboard answering:

WHAT SHOULD I FIX TODAY?

Cards:

Total Marketplaces
Connected Stores
Total Listings
Average MarketRank Score
Critical Issues
High Opportunity Listings
Keyword Opportunities
Missing Attributes
Price Opportunities
Listings Needing Attention
Recent Analyses

## 35. GLOBAL MARKETPLACE FILTER

Global filter:

ALL MARKETPLACES
Amazon
eBay
Walmart
Etsy
AliExpress
Alibaba

Also support region filtering.

Examples:
Amazon US
Amazon UK
Amazon DE
eBay US
eBay UK
Walmart US

Do not assume one country or USD.

## 36. MARKETPLACE SEO PROFILES

Create:

AmazonSeoProfile
EbaySeoProfile
WalmartSeoProfile
EtsySeoProfile
AliExpressSeoProfile
AlibabaSeoProfile

Each profile contains marketplace-specific:

title rules
field availability
important attributes
description rules
tag rules
bullet capabilities
identifier requirements
variation requirements
image recommendations
category requirements
SEO weights
content constraints

Do NOT assume one universal listing structure.

## 37. MARKETPLACE RULE VERIFICATION

Before hard-coding marketplace limits or requirements:

consult the marketplace's current official seller documentation.

Store configurable rules in:

packages/[marketplace]/config/

Never scatter limits across UI files.

## 39. OFFICIAL LISTING QUALITY

Where a marketplace provides an official seller listing-quality score:

store it separately.

Example conceptual distinction:

Marketplace Official Quality Score:
82

MarketRank SEO Score:
71

Never merge them into one score without explaining the difference.

## 50. SECURITY

Follow extension security best practices.

No eval(). No remote executable code. Sanitize HTML. Validate imported JSON. Protect against XSS. Strict CSP. Minimal host permissions. Minimal browser permissions.

Never transmit user/listing data to a server in V1 unless explicitly enabled.

## 51. PRIVACY

Create a Privacy section.

Default behavior:
Local processing.

Clearly indicate:
- What gets collected
- What stays local
- What external requests are made
- Why requests are needed

Provide:
- Delete All Local Data
- Export Data

## 52. OPTIONAL FREE AI / LOCAL MODEL ARCHITECTURE

Do not make AI necessary for V1.

However create AIProvider interface.

Future providers:
GeminiProvider, OpenAIProvider, AnthropicProvider, OllamaProvider, WebLLMProvider

Explore local/free inference possibilities such as:
Ollama, WebLLM, browser-compatible small models

AI failures must never break basic SEO analysis.

When there is no AI provider, Prompt Builder must still work perfectly.

## 53. FUTURE AI BRAIN

Prepare architecture for a future intelligence layer called:
MarketRank Brain

It could eventually perform:
semantic keyword clustering, product classification, SEO reasoning, competitive interpretation, listing rewriting, keyword intent classification, opportunity prediction, anomaly detection, historical insights.

Keep this separated from scraping and the base application.

## 54. API READY ARCHITECTURE

Create interfaces for future:
Google Ads data, marketplace APIs, keyword providers, SERP APIs, AI providers, product-data providers, pricing providers.

Use dependency injection/provider patterns.
A provider response should be normalized.

Example:
```json
{ "value": 5400, "source": "future-keyword-provider", "type": "verified", "confidence": 0.95, "fetchedAt": "..." }
```

## 55. ERROR HANDLING

Never crash when a field cannot be extracted.
Use Result-style responses.

Show:
- Data unavailable
- Element not detected
- Marketplace page unsupported
- Marketplace layout may have changed

Log developer details separately.

## 56. TESTING

Write tests.

Unit tests:
keyword extraction, n-grams, scoring, keyword classification, price statistics, profit calculator, HTML sanitizer, data normalization.

Fixture tests:
saved sanitized marketplace HTML fixtures.

Adapter tests:
eBay, Amazon, Walmart, etc.

Do not depend on live websites for every automated test.

## 57. DEMO MODE

Create sample data so UI can be developed/tested without hitting marketplace websites.

- Demo Product
- Demo Keywords
- Demo Competitors
- Demo Trend Data

Make DEMO badges obvious.

## 58. DESIGN SYSTEM

Visual style:
Professional B2B SaaS.
Clean. Dense but readable. Premium. Fast. Data-focused.
Avoid copying Helium 10's visual design.

Use:
cards, tabs, tables, badges, tooltips, side panel drawers, progress indicators.
Responsive from narrow extension side panel to full dashboard.

Support:
- Light Mode
- Dark Mode

## 59. COLOR SEMANTICS

Use consistent semantic meaning:
- Green: Strong / Opportunity
- Yellow: Improve / Medium confidence
- Red: Critical / Weak
- Blue: Information
- Gray: Unavailable

Ensure accessible contrast.

## 60. EXPLANATION TOOLTIPS

Complex metrics require tooltips.

Examples:
Opportunity Score
"MarketRank's heuristic estimate based on relevance, public demand signals, competition signals, keyword gaps and buyer intent. This is not an official marketplace metric."

Trend Index
"Relative search interest. It does not represent exact monthly search volume."

Observed Rank
"The listing position observed for this exact query at the recorded time."

## 61. IMPORTANT PRODUCT HONESTY RULE

The application MUST never mislead users.
Do not fake:
Search volume, CPC, Sales, Revenue, Rank, Traffic, Conversion rate, Marketplace algorithm information.

If exact data is impossible in free mode:
say so.
Then offer useful proxy signals.

The credibility of the product is more important than displaying impressive fake numbers.

## 62. IMPLEMENTATION PHASES

Do not attempt the entire platform in one uncontrolled code generation pass.
Build systematically.

**PHASE 1: Foundation**
- Manifest V3
- React
- TypeScript
- Vite
- Tailwind
- routing
- storage
- extension popup
- side panel
- core types
- provider architecture
- marketplace adapter architecture
- Ensure project builds.

**PHASE 2: eBay extraction**
- Build and test eBay adapter.
- Ensure real page extraction works.

**PHASE 3: SEO engine**
- keyword extraction
- keyword classification
- score engine
- audit engine
- recommendations

**PHASE 4: Keyword Explorer**
- related terms
- n-grams
- marketplace suggestions where safely accessible
- filters
- opportunity scoring

**PHASE 5: Competitors**
- search-result extraction
- competitor selection
- comparison
- keyword gap

**PHASE 6: Pricing**
- competitor prices
- price statistics
- profit calculator

**PHASE 7: Description + Prompt Builder**
- HTML optimizer
- SEO AI prompt generator
- copy/export

**PHASE 8: Additional Marketplaces**
- Amazon
- Walmart
- Alibaba
- AliExpress
- Etsy

**PHASE 9: Testing / Performance / UX polish**

## 63. ANTIGRAVITY WORKING METHOD

You are operating as an autonomous coding agent.
Before writing substantial code:
Inspect repository.
Create architecture plan.
Identify risks.
Create task checklist.
Implement smallest complete vertical slice.
Run typecheck.
Run tests.
Run build.
Fix errors.
Test extension behavior.
Continue next phase.
Do not create hundreds of files before testing the foundation.

After every major phase:
run:
`npm test` `npm run typecheck` `npm run build`

or appropriate equivalents.
Never leave known TypeScript errors.

## 64. BROWSER TESTING

Use your browser capabilities to test the extension where possible.

Verify:
popup, side panel, current page detection, analysis tables, scrolling, empty states, errors, dark mode, responsive layout.

Capture artifacts/screenshots when useful for verification.

## 65. CODE QUALITY

Requirements:
- Strict types
- Small components
- Separation of concerns
- Reusable hooks
- No giant 2,000-line components
- No duplicate business logic
- No magic constants scattered around
- Document non-obvious algorithms
- Use domain-specific types
- Separate UI / extraction / scoring / storage

## 66. FOLDER STRUCTURE

Use an architecture similar to:
`src/`
`background/` `content/` `popup/` `sidepanel/`
`components/`
`features/` `analysis/` `keywords/` `competitors/` `pricing/` `seo/` `prompt-builder/` `description-builder/`
`adapters/` `marketplaces/` `ebay/` `amazon/` `walmart/` `alibaba/` `aliexpress/` `etsy/`
`engines/` `seo/` `keywords/` `scoring/` `pricing/`
`providers/` `trends/` `keyword-data/` `ai/` `marketplace/`
`storage/` `services/` `utils/` `hooks/` `types/` `config/` `workers/`
`tests/` `fixtures/`
`docs/`

You may improve this structure if there is a strong architectural reason.

## 67. REQUIRED MVP USER FLOW

This scenario MUST work end-to-end:
- User visits an eBay product.
- User clicks extension.
- Extension recognizes eBay.
- User clicks Analyze Listing.
- Product data is extracted.
- SEO Score appears.
- Listing weaknesses appear.
- Existing keywords appear.
- Keywords are classified.
- Related keyword candidates appear.
- Keyword opportunity scores appear.
- User chooses competitors.
- Price comparison appears.
- Keyword-gap analysis appears.
- User opens AI Prompt.
- Extension produces complete SEO optimization prompt.
- User opens Description Builder.
- Clean HTML SEO description is generated from available factual product data and deterministic templates.
- User copies prompt/description.
- Analysis is stored locally.

This vertical workflow is more important than supporting many half-working features.

## 68. HTML DESCRIPTION TEMPLATE ENGINE FOR NON-AI V1

Because V1 does not require an AI API, build deterministic description generation.

Inputs:
Product name, Category, Brand, Features, Benefits (inferred only when safely supported), Specifications, Compatibility, Package contents, Condition, Known keywords.

Generate structured HTML from templates.
Example structure:
```html
<section>
  <h2>[Product Name]</h2>
  <p>[fact-based overview]</p>
  <h3>Key Features</h3>
  <ul> <li>...</li> </ul>
  <h3>Specifications</h3>
  <ul> <li>...</li> </ul>
  <h3>Compatibility</h3>
  <p>...</p>
  <h3>Package Contents</h3>
  <ul> <li>...</li> </ul>
</section>
```

Only render sections when data exists.
Never invent missing facts.

## 69. PRODUCT SEO ACTION PLAN

At bottom of every analysis generate:
SEO ACTION PLAN

Example:
Priority 1: Rewrite title around primary query.
Priority 2: Complete missing item specifics.
Priority 3: Add three relevant competitor-gap terms naturally.
Priority 4: Improve description semantic coverage.
Priority 5: Evaluate pricing against competitor median.

Include estimated impact:
- High
- Medium
- Low

Do not promise sales/ranking outcomes.

## 70. EXPORT

Allow export:
- Listing Audit (PDF later, CSV)
- Keywords (CSV)
- Competitors (JSON)
- Project (HTML Description, Plain Text AI Prompt)

V1 priority:
CSV, JSON, HTML, TXT

## 71. COPY FUNCTIONS

Provide one-click:
- Copy Keywords
- Copy Primary Keywords
- Copy Long-Tail Keywords
- Copy Missing Keywords
- Copy AI Prompt
- Copy HTML
- Copy Optimized Title

Show success toast.

## 72. SETTINGS

Settings:
- Marketplace Country
- Currency
- Language
- Maximum competitors
- Keyword minimum length
- Stopwords
- Scoring weights
- Debug mode
- Local storage controls
- AI provider — future
- Data providers — future

## 73. INTERNATIONALIZATION

Prepare for:
English initially.
Architecture should support localization later.

Marketplace regions should be distinct.
Examples:
- Amazon US, Amazon UK, Amazon DE
- eBay US, eBay UK, eBay AU

Do not assume USD globally.

## 74. DOCUMENTATION

Create:
- README.md
- ARCHITECTURE.md
- MARKETPLACE_ADAPTERS.md
- SCORING.md
- DATA_SOURCES.md
- PRIVACY.md
- CONTRIBUTING.md

Explain:
- How to install extension locally
- How to build
- How adapters work
- How scoring works
- How to add a marketplace
- How future providers plug in

## 75. ACCEPTANCE CRITERIA

The MVP is successful when:
- extension installs without errors
- eBay listing detection works
- eBay listing extraction works on supported layouts
- SEO scoring works
- user can inspect why score was assigned
- keyword extraction works
- keyword classification works
- related-keyword engine works using available free signals/local expansion
- competitor selection works
- keyword gap works
- price comparison works
- calculator works
- AI prompt generation works without AI API
- HTML description builder works without AI API
- no fabricated search volume/CPC exists
- local storage works
- export works
- tests pass
- production build passes

## 76. DO NOT DO THESE THINGS

Do NOT:
- create fake backend endpoints
- invent search volume
- invent CPC
- invent sales estimates presented as facts
- hardcode sample numbers into production views
- label Google Trends as search volume
- pretend extracted keywords definitely cause ranking
- copy competitor proprietary products
- bypass anti-bot protections
- store sensitive browsing information unnecessarily
- expose credentials
- use remote code execution
- generate unsafe HTML
- build everything in one massive component
- add unnecessary paid services
- require AI to run fundamental features

## 77. FUTURE PREMIUM ROADMAP

Architect now, but do not block MVP on:
Verified Search Volume APIs, Google Ads CPC, Historical keyword ranks, Marketplace APIs, Sales estimates, Revenue estimates, Advanced trend history, Cloud accounts, Team workspaces, Scheduled rank tracking, AI-generated descriptions, Semantic embedding search, Vector databases, AI competitor summaries, Listing experiments, A/B tests, Global marketplace intelligence, Automated reports.

## 78. FINAL DEVELOPMENT INSTRUCTION

Start by producing:
A. Technical architecture B. Extension permission plan C. Data model D. Marketplace adapter interface E.
SEO scoring design F. Keyword intelligence architecture G. Directory structure H. Development phases I.
Known technical limitations J. Security/privacy considerations

Then begin implementation with Phase 1, followed by the eBay vertical slice.
Do not stop after creating a plan.
Actually create the code.
After creating each phase:
- inspect generated files
- execute the build
- execute tests
- fix errors
- verify UI behavior
- document completed functionality

Do not tell me that a feature works unless you have verified it as far as the development environment permits.

When implementation choices conflict, prioritize in this order:
1. Accuracy
2. User trust
3. Stable architecture
4. Marketplace compliance
5. Performance
6. UX
7. Number of features

The end goal is to build a serious marketplace intelligence platform—not a demo with fake analytics.
BEGIN NOW.
