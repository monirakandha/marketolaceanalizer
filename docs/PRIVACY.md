# Privacy

MarketRank is built with a privacy-first mindset (Rule 51).

## Default Behavior
**Local processing is the default.** 
All product parsing, keyword extraction, and SEO scoring happens locally in your browser.

### What Stays Local
- Scraped listing content (titles, descriptions, prices).
- Competitor analyses.
- Keyword gap data.
- User configurations (settings, API keys).
- Local storage projects.

### What External Requests Are Made
MarketRank may make external network requests *only* if you configure and enable third-party providers. Examples:
- If you connect a Gemini API key for AI generation.
- If you authorize the Google Ads API for search volume.
- If you use a Marketplace API for automated syncing.

### Data Controls
Users have explicit control over their data:
- **Delete All Local Data**: One-click wipe of all stored analyses.
- **Export Data**: Export analyses as JSON, CSV, TXT, or HTML.
- **Secrets**: API keys and secrets are stored securely in browser storage and never transmitted to our servers (we don't have servers for V1). Secrets are never revealed in the UI once saved.
