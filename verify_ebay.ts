import { EbayPageAdapter } from './packages/ebay/src/index.js';
import { calculateSeoScore } from './packages/seo-engine/src/index.js';
import { JSDOM } from 'jsdom';
import fs from 'fs';

async function verify() {
    try {
        console.log('Fetching live eBay page...');
        // Using a generic query for a popular product to get a stable listing if possible, or just a known search.
        // Let's search and grab the first item, or just use a known URL format.
        // Actually, fetching directly might hit captchas or blocks.
        // Let's try to fetch a common item.
        const res = await fetch('https://www.ebay.com/itm/134720042456'); // example iPhone or similar
        const html = await res.text();
        
        console.log('Fetched HTML length:', html.length);
        
        const dom = new JSDOM(html, { url: 'https://www.ebay.com/itm/134720042456' });
        const document = dom.window.document;
        
        const adapter = new EbayPageAdapter();
        const pageType = adapter.detectPageType('https://www.ebay.com/itm/134720042456');
        console.log('Page Type detected:', pageType);
        
        if (pageType === 'PRODUCT') {
            const listing = adapter.extractListing(document);
            console.log('Extracted Listing:', JSON.stringify(listing, null, 2));
            
            const seoScore = calculateSeoScore(listing);
            console.log('SEO Score:', seoScore.score);
            console.log('Weaknesses:', seoScore.breakdown);
        }
    } catch (err) {
        console.error('Error during verification:', err);
    }
}

verify();
