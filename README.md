# MarketRank Analyzer

MarketRank is a serious B2B SaaS marketplace intelligence extension.
It is designed to provide actionable SEO insights, keyword exploration, and listing optimization for sellers across major marketplaces like eBay, Amazon, Walmart, and others, operating purely in the browser in a "free-first" mode that prioritizes user trust and data accuracy.

## Core Principles
1. **Free-First Product Rule**: The core product works without requiring paid third-party APIs (no paid SEO APIs, no paid proxies, etc.).
2. **Data Trust Rule**: We never fabricate data. If data is unavailable, we show `UNAVAILABLE`. If it is estimated, we label it `ESTIMATED`.
3. **Data Source Badges**: Every important metric displays its source (e.g., `OFFICIAL API`, `LIVE PAGE`, `STRUCTURED DATA`).

## How to Install the Extension Locally
1. Clone the repository and install dependencies using `pnpm install`.
2. Build the extension by running: `npm run build` or `pnpm run build` at the root of the project.
3. Open your Chromium-based browser (Chrome, Edge, Brave) and go to the extensions page (`chrome://extensions/`).
4. Enable **Developer Mode** in the top right corner.
5. Click **Load unpacked** and select the `apps/extension/dist` directory (or wherever the build output is generated).
6. The MarketRank icon will appear in your browser's toolbar and side panel.

## How to Build
The project is structured as a turborepo monorepo.
- `pnpm install` installs all workspace dependencies.
- `pnpm run build` builds all packages and apps (including the browser extension) in topological order.
- `pnpm run dev` starts development mode for rapid iteration.
- `pnpm run typecheck` runs TypeScript compiler checks across all packages.
- `pnpm test` runs the vitest test suite.

## Project Structure
- `apps/extension`: The main Chrome extension (Manifest V3, React, Vite, Tailwind).
- `packages/marketplace-core`: Shared types, models, and base adapter classes.
- `packages/ebay`: The eBay specific PageAdapter and logic.
- `packages/seo-engine`: The scoring engine and keyword extraction logic.

For more detailed information, see the other docs in the `docs/` folder.
