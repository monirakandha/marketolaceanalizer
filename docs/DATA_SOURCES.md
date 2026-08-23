# Data Sources and Providers

MarketRank relies on various data sources. Based on the **Provider Manager Architecture (Rule 13)**, each data source acts as an independent provider. If a provider fails or is unconfigured, the application must gracefully degrade and continue functioning with the remaining data.

## Current Data Sources
1. **Live Marketplace Pages**: Scraped locally in the user's browser via Marketplace Adapters (e.g. `AmazonPageAdapter`, `EbayPageAdapter`). This is a *Free* provider.
2. **JSON-LD**: Embedded structured data from marketplace pages.
3. **Local NLP / Heuristics**: Our SEO and keyword extraction algorithms running entirely within the extension.

## How Future Providers Plug In
MarketRank uses an API Ready Architecture (Rule 54). Future data providers (e.g. Google Ads, Google Trends, LLM AIs like Gemini) will plug into the `ProviderManager`.

A standard provider implements a common interface:
```typescript
interface DataProvider {
  id: string;
  detectAvailableProviders(): boolean;
  testConnection(): Promise<boolean>;
  handleQuota(): void;
}
```

If Google Ads is unavailable, the system falls back to listing keywords, n-grams, and local heuristics, and sets search volume to `UNAVAILABLE` (Rule 18).
If Gemini AI is unavailable, prompt generation uses deterministic templates and local NLP (Rule 20, Rule 68).

## Display Conventions
Data from providers MUST display a source badge (Rule 12). Examples:
- `OFFICIAL API`
- `LIVE PAGE`
- `ESTIMATED`
- `AI SUGGESTION`
- `UNAVAILABLE`
