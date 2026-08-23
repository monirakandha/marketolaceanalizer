import { describe, it, expect, beforeEach } from 'vitest';
import { EbayPageAdapter } from '../index';
import { readFileSync } from 'fs';
import { join } from 'path';
import { JSDOM } from 'jsdom';

describe('EbayPageAdapter', () => {
  let adapter: EbayPageAdapter;
  let document: Document;

  beforeEach(() => {
    adapter = new EbayPageAdapter();
    const html = readFileSync(join(__dirname, '__fixtures__', 'ebay-product.html'), 'utf-8');
    const dom = new JSDOM(html, { url: 'https://www.ebay.com/itm/1234567890' });
    document = dom.window.document;
  });

  it('detects correct marketplace', () => {
    expect(adapter.getMarketplaceName()).toBe('eBay');
    expect(adapter.detectMarketplace('https://www.ebay.com/itm/123')).toBe(true);
    expect(adapter.detectMarketplace('https://www.ebay.co.uk/itm/123')).toBe(true);
    expect(adapter.detectMarketplace('https://www.amazon.com/dp/123')).toBe(false);
  });

  it('detects correct page types', () => {
    expect(adapter.detectPageType('https://www.ebay.com/itm/123')).toBe('PRODUCT');
    expect(adapter.detectPageType('https://www.ebay.com/sch/i.html?_nkw=ps5')).toBe('SEARCH_RESULTS');
    expect(adapter.detectPageType('https://www.ebay.com/b/Video-Games/1249/bn_1853618')).toBe('CATEGORY');
    expect(adapter.detectPageType('https://www.ebay.com/str/bestbuy')).toBe('SELLER_STORE');
    expect(adapter.detectPageType('https://www.ebay.com/other')).toBe('UNKNOWN');
  });

  it('extracts full listing data accurately', () => {
    const listing = adapter.extractListing(document);

    // Title
    expect(listing.title).toBe('Sony PlayStation 5 Console'); // Preferred JSON-LD

    // Price
    expect(listing.price).toBe(499.99);
    expect(listing.currency).toBe('USD');

    // Condition
    expect(listing.condition).toBe('https://schema.org/NewCondition'); // from json-ld
    
    // Description
    expect(listing.description).toBe('JSON-LD Description of PS5'); // Preferred JSON-LD

    // Images
    expect(listing.images).toContain('https://i.ebayimg.com/images/g/ps5.jpg');
    // from dom fallback
    expect(listing.images).toContain('https://i.ebayimg.com/images/g/ps5-1.jpg');
    expect(listing.images).toContain('https://i.ebayimg.com/images/g/ps5-2.jpg');

    // Seller
    expect(listing.sellerName).toBe('BestBuySeller');

    // Stats
    expect(listing.soldCount).toBe(1234);
    expect(listing.rating).toBe(4.8);
    expect(listing.reviewCount).toBe(450);

    // Attributes
    expect(listing.attributes).toHaveProperty('Storage Capacity', '825 GB');
    expect(listing.attributes).toHaveProperty('Model', 'Sony PlayStation 5');

    // Variants
    expect(listing.variants).toBeDefined();
    expect(listing.variants?.length).toBe(2);
    expect(listing.variants?.[0].value).toBe('White');
    expect(listing.variants?.[0].available).toBe(true);
    expect(listing.variants?.[1].value).toBe('Black');
    expect(listing.variants?.[1].available).toBe(false);

    // Shipping
    expect(listing.delivery?.isFreeShipping).toBe(true);
    expect(listing.delivery?.shippingText).toBe('Free shipping');

    // Sponsored
    expect(listing.sponsoredStatus).toBe(true);
  });

  it('extracts search results accurately', () => {
    // For search, we need a small inline DOM since the main is a product page
    const searchHtml = `
      <html><body>
        <div class="s-item">
            <div data-item-id="987"></div>
            <div class="s-item__title">PS5 Digital</div>
            <div class="s-item__price">$399.00</div>
        </div>
        <div class="s-item">
            <div data-item-id="654"></div>
            <div class="s-item__title">PS5 Controller</div>
            <div class="s-item__price">$69.00</div>
            <div class="s-item__title--sponsored"></div>
        </div>
      </body></html>
    `;
    const searchDom = new JSDOM(searchHtml, { url: 'https://www.ebay.com/sch/i.html' });
    const results = adapter.extractSearchResults(searchDom.window.document);

    expect(results).toHaveLength(2);
    expect(results[0].title).toBe('PS5 Digital');
    expect(results[0].price).toBe('$399.00');
    expect(results[0].sponsored).toBe(false);

    expect(results[1].title).toBe('PS5 Controller');
    expect(results[1].sponsored).toBe(true);
  });
});
