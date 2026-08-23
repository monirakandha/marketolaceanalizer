# Marketplace Adapters

## How Adapters Work
Marketplace Adapters are responsible for extracting structured product data from live marketplace pages (like Amazon, eBay, Walmart). They follow the **Browser Marketplace Adapters Architecture (Rule 26)** to safely parse DOM elements and JSON-LD structured data in the browser.

Each adapter inherits from `BasePageAdapter` located in `packages/marketplace-core` and implements the `MarketplaceAdapter` interface.

Adapters perform the following tasks:
1. **detectMarketplace(url)**: Identifies if a URL belongs to the marketplace.
2. **detectPageType(url)**: Classifies the page as PRODUCT, SEARCH_RESULTS, CATEGORY, SELLER_STORE, or UNKNOWN.
3. **Extraction Methods**: Methods like `extractListing`, `extractPrice`, `extractImages`, etc. parse the current `document`.

### Extraction Priorities
As per **Rule 27 (Extraction Priority)**, data extraction prioritizes the most stable sources:
1. **JSON-LD** (`<script type="application/ld+json">`)
2. Embedded structured state
3. Semantic HTML
4. Stable data attributes (e.g. `data-testid`)
5. Marketplace specific selectors
6. Visible-text parsing

## How to Add a Marketplace
To add a new marketplace (e.g., Etsy):
1. **Create a package**: Create `packages/etsy` following the structure of `packages/ebay`.
2. **Implement the Adapter**: Create `EtsyPageAdapter.ts` extending `BasePageAdapter`.
3. **Define Config/SEO Profile**: Define marketplace-specific constraints and SEO rules in `packages/etsy/src/config/seoProfile.ts` (e.g., title length limits).
4. **Register**: Add the adapter to the global registry or factory inside the extension's background/content scripts.
5. **Test**: Use saved HTML fixtures (do not depend on live websites) to create robust unit tests for extraction.
