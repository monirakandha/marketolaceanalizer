import { defineBackground } from 'wxt/sandbox';
import { calculateSeoScore, analyzeListingWeaknesses, generateRelatedKeywords } from '@marketrank/seo-engine';

export default defineBackground(() => {
  console.log('MarketRank AI: Background script initialized');

  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'SAVE_LISTING') {
      const listing = message.data;
      chrome.storage.local.set({ pending_import: listing })
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.message }));
        
      return true;
    }

    if (message.action === 'SET_TOKEN') {
      chrome.storage.session.set({ sanctum_token: message.token })
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.message }));
        
      return true;
    }
    
    if (message.action === 'GET_TOKEN') {
      chrome.storage.session.get('sanctum_token')
        .then(res => sendResponse({ success: true, token: res.sanctum_token || null }))
        .catch(err => sendResponse({ success: false, error: err.message }));
        
      return true;
    }

    if (message.action === 'ANALYZE_LISTING') {
      try {
        const listing = message.payload;
        const score = calculateSeoScore(listing);
        const weaknesses = analyzeListingWeaknesses(listing);
        
        // Background generation of related keywords
        generateRelatedKeywords({ listing }).then(keywords => {
          sendResponse({ 
            success: true, 
            data: {
              ...score,
              weaknesses,
              keywords
            } 
          });
        }).catch(err => {
          console.error('Keyword generation error:', err);
          sendResponse({ 
            success: true, 
            data: {
              ...score,
              weaknesses,
              keywords: []
            } 
          });
        });
        
        return true; // Keep message channel open for async response
      } catch (err: any) {
        console.error('Analysis error:', err);
        sendResponse({ success: false, error: err.message });
      }
        
      return true;
    }
  });
});
