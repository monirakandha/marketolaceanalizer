import { defineContentScript } from 'wxt/sandbox';
import { createShadowRootUi } from 'wxt/client';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { InjectedSidebar } from '../components/InjectedSidebar';
import { useExtensionStore } from '../content-scripts/store';

import { MarketplaceAdapter, PageObserver, buildPageDiagnostics, PageDiagnostics } from '@marketrank/marketplace-core';
import { AmazonPageAdapter } from '@marketrank/amazon';
import { EbayPageAdapter } from '@marketrank/ebay';
import { WalmartPageAdapter } from '@marketrank/walmart';
import { EtsyPageAdapter } from '@marketrank/etsy';
import { AliExpressPageAdapter } from '@marketrank/aliexpress';
import { AlibabaPageAdapter } from '@marketrank/alibaba';

import { checkBridge } from '../content-scripts/bridge';

export default defineContentScript({
  matches: [
    '*://*.amazon.com/*',
    '*://*.ebay.com/*',
    '*://*.walmart.com/*',
    '*://*.etsy.com/*',
    '*://*.aliexpress.com/*',
    '*://*.alibaba.com/*',
    '<all_urls>'
  ],
  async main(ctx) {
    if (checkBridge()) {
      return;
    }

    console.log('MarketRank AI: Universal content script injected');

    // Mount the UI
    const ui = await createShadowRootUi(ctx, {
      name: 'marketrank-sidebar',
      position: 'inline',
      anchor: 'body',
      append: 'last',
      onMount: (container) => {
        const root = ReactDOM.createRoot(container);
        root.render(<InjectedSidebar />);
        return root;
      },
      onRemove: (root) => {
        root?.unmount();
      }
    });
    
    ui.mount();

    let currentDiagnostics: PageDiagnostics | null = null;
    let observer: PageObserver | null = null;

    function getAdapterForDomain(hostname: string): MarketplaceAdapter | null {
      if (hostname.includes('amazon.com')) return new AmazonPageAdapter();
      if (hostname.includes('ebay.com')) return new EbayPageAdapter();
      if (hostname.includes('walmart.com')) return new WalmartPageAdapter();
      if (hostname.includes('etsy.com')) return new EtsyPageAdapter();
      if (hostname.includes('aliexpress.com')) return new AliExpressPageAdapter();
      if (hostname.includes('alibaba.com')) return new AlibabaPageAdapter();
      return null;
    }

    const adapter = getAdapterForDomain(window.location.hostname);
    if (adapter) {
      observer = new PageObserver(adapter, (diagnostics) => {
        currentDiagnostics = diagnostics;
        console.log('MarketRank AI: Page diagnostics updated', diagnostics);
        useExtensionStore.getState().setDiagnostics(diagnostics);
        
        const pageType = adapter.detectPageType(window.location.href);
        if (pageType === 'PRODUCT') {
            useExtensionStore.getState().setLoading(true);
            const listing = adapter.extractListing(document);
            
            // Ask background script for analysis
            browser.runtime.sendMessage({
              action: 'ANALYZE_LISTING',
              payload: listing
            }).then(response => {
              if (response && response.success) {
                useExtensionStore.getState().setSeoScore(response.data);
              }
            }).catch(console.error).finally(() => {
                useExtensionStore.getState().setLoading(false);
            });
        }
        
        // Notify any active listeners (e.g., Popup or Sidebar)
        browser.runtime.sendMessage({
          action: 'PAGE_DIAGNOSTICS_UPDATED',
          payload: diagnostics
        }).catch(() => {
          // Ignore errors when no listeners are active (e.g. popup is closed)
        });
      }, {
        debounceMs: 500,
        maxBatchSize: 50
      });
      observer.start();
    }

    browser.runtime.onMessage.addListener((message: any, sender: any, sendResponse: (response?: any) => void) => {
      if (message.action === 'GET_PAGE_DIAGNOSTICS') {
        if (!adapter) {
          sendResponse({ success: false, error: 'Unsupported marketplace domain: ' + window.location.hostname });
          return;
        }
        
        // Return cached diagnostics, or build it immediately if not yet ready
        if (currentDiagnostics) {
          sendResponse({ success: true, data: currentDiagnostics });
        } else {
          const diag = buildPageDiagnostics(adapter, window.location.href);
          sendResponse({ success: true, data: diag });
        }
        return;
      }

      if (message.action === 'EXTRACT_LISTING') {
        try {
          const adapter = getAdapterForDomain(window.location.hostname);
          
          if (!adapter) {
            sendResponse({ success: false, error: 'Unsupported marketplace domain: ' + window.location.hostname });
            return;
          }

          const pageType = adapter.detectPageType(window.location.href);
          
          if (pageType === 'PRODUCT') {
            const listing = adapter.extractListing(document);
            sendResponse({ success: true, data: listing });
          } else if (pageType === 'SEARCH_RESULTS') {
            const results = adapter.extractSearchResults(document);
            sendResponse({ success: true, data: results, type: 'SEARCH_RESULTS' });
          } else {
            sendResponse({ success: false, error: `Not a recognized ${adapter.getMarketplaceName()} product or search page.` });
          }
        } catch (error: any) {
          console.error(error);
          sendResponse({ success: false, error: error.message });
        }
      }
    });
  },
});
