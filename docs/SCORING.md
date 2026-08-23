# SEO Scoring Engine

## How Scoring Works
The `seo-engine` package contains the core algorithms used to score a listing's SEO. It evaluates the listing based on a combination of rules, marketplace profiles, and keyword intelligence.

### Overall MarketRank Score
The overall score (out of 100) is calculated by evaluating various components of a listing:
- **Title Optimization**: Length, keyword placement, exact vs. broad matches.
- **Description Quality**: Word count, semantic coverage, readability.
- **Images/Media**: Image count, resolution (if available).
- **Listing Completeness**: Usage of required/recommended item specifics and variations.
- **Competitive Gaps**: Missing high-opportunity keywords.

### Marketplace Rules
Each marketplace has its own `SeoProfile` (e.g., `EbaySeoProfile`, `AmazonSeoProfile`).
A perfect title on eBay may not be a perfect title on Amazon (due to character limits, keyword stuffing rules, and algorithm differences). The scoring engine adjusts its baseline parameters depending on the active `SeoProfile`.

### Opportunity Score
MarketRank also estimates an **Opportunity Score** for keywords. This is a heuristic estimate based on relevance, public demand signals, and competition, NOT official search volume.

**Rule 11 (Data Trust Rule)** and **Rule 61 (Product Honesty Rule)** strictly enforce that we *never* fabricate search volume or marketplace ranks in our scoring mechanisms. If data is unavailable, we offer proxy signals instead of fake data.

### Validation & Action Plan
At the bottom of every analysis, an **SEO ACTION PLAN** (Rule 69) is generated, proposing prioritized fixes with estimated impact (High, Medium, Low).
