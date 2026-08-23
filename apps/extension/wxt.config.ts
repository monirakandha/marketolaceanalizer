import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  manifest: {
    manifest_version: 3,
    name: 'MarketRank AI',
    description: 'Multi-Marketplace Seller Growth & Intelligence Platform',
    version: '0.1.0',
    permissions: ['storage', 'activeTab', 'scripting'],
    host_permissions: [
      '*://*.amazon.com/*',
      '*://*.ebay.com/*',
      '*://*.walmart.com/*',
      '*://*.etsy.com/*',
      '*://*.aliexpress.com/*',
      '*://*.alibaba.com/*',
      'http://localhost/*'
    ],
    content_security_policy: {
      extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'none';"
    }
  },
  vite: () => ({
    resolve: {
      alias: {
        'node-fetch': 'd:/marketplace analyzer/apps/extension/src/polyfills/node-fetch-shim.js',
      }
    },
    build: {
      rollupOptions: {
        external: [
          'node:net',
          'node:tls',
          'node:dns',
          'node:fs',
          'node:path',
          'node:crypto',
          'node:os',
          'node:child_process',
          'node:util',
          'node:stream',
          'node:buffer',
          'worker_threads',
          'node:process',
          'node:stream/web'
        ],
        output: {
          globals: {
            'node:net': '{}',
            'node:tls': '{}',
            'node:dns': '{}',
            'node:fs': '{}',
            'node:path': '{}',
            'node:crypto': '{}',
            'node:os': '{}',
            'node:child_process': '{}',
            'node:util': '{}',
            'node:stream': '{}',
            'node:buffer': '{}',
            'worker_threads': '{}',
            'node:process': '{}',
            'node:stream/web': '{}'
          }
        }
      }
    }
  })
});

