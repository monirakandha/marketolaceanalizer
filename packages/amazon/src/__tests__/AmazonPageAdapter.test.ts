import { describe, it, expect } from 'vitest';
import { AmazonPageAdapter } from '../index';
import { JSDOM } from 'jsdom';

describe('AmazonPageAdapter', () => {
  const adapter = new AmazonPageAdapter();

  it('detects marketplace correctly', () => {
    expect(adapter.detectMarketplace('https://www.amazon.com/dp/B08F7PTF53')).toBe(true);
    expect(adapter.detectMarketplace('https://www.ebay.com/itm/123')).toBe(false);
  });

  it('detects page type correctly', () => {
    expect(adapter.detectPageType('https://www.amazon.com/dp/B08F7PTF53')).toBe('PRODUCT');
    expect(adapter.detectPageType('https://www.amazon.com/s?k=laptop')).toBe('SEARCH_RESULTS');
    expect(adapter.detectPageType('https://www.amazon.com/b/node=123')).toBe('CATEGORY');
  });

  it('extracts listing gracefully with minimal DOM', () => {
    const dom = new JSDOM(`
      <html>
        <head><title>Amazon Product</title></head>
        <body>
          <span class="a-price"><span class="a-offscreen">$49.99</span></span>
          <ul id="feature-bullets">
            <li><span class="a-list-item">Feature 1</span></li>
            <li><span class="a-list-item">Feature 2</span></li>
          </ul>
        </body>
      </html>
    `, { url: 'https://www.amazon.com/dp/B08F7PTF53' });

    const listing = adapter.extractListing(dom.window.document as any);
    
    expect(listing.title).toBe('Amazon Product');
    expect(listing.price).toBe(49.99);
    expect(listing.attributes?.bullet_points).toBe('Feature 1|Feature 2');
    expect(listing.description).toBe('Feature 1\nFeature 2');
  });

  it('handles structured data correctly', () => {
    const dom = new JSDOM(`
      <html>
        <head>
          <title>Amazon Product</title>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Product",
              "name": "Structured Name",
              "description": "Structured Description",
              "offers": {
                "price": "59.99",
                "priceCurrency": "USD"
              }
            }
          </script>
        </head>
        <body></body>
      </html>
    `, { url: 'https://www.amazon.com/dp/B08F7PTF53' });

    const listing = adapter.extractListing(dom.window.document as any);
    
    expect(listing.title).toBe('Structured Name');
    expect(listing.price).toBe(59.99);
    expect(listing.currency).toBe('USD');
    expect(listing.description).toBe('Structured Description');
  });
});
