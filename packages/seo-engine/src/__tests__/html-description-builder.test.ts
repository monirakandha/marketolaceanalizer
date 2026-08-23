import { describe, it, expect } from 'vitest';
import { buildHtmlDescription } from '../html-description-builder';
import { ProductMaster } from '@marketrank/types';

describe('HTML Description Builder', () => {
  it('builds a clean HTML description strictly from ProductMaster facts', () => {
    const product: ProductMaster = {
      id: '1',
      name: 'Sony PlayStation 5',
      brand: 'Sony',
      model: 'CFI-1000',
      description: 'The latest gaming console from Sony.',
      features: ['Ray tracing', '4K gaming'],
      dimensions: { length: 15, width: 10, height: 4, unit: 'inches' },
      packageContents: ['Console', 'Controller', 'HDMI Cable'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const html = buildHtmlDescription(product, { marketplace: 'ecommerce' });

    expect(html).toContain('<h2>Sony PlayStation 5</h2>');
    expect(html).toContain('<p>The latest gaming console from Sony.</p>');
    expect(html).toContain('<h3>Key Features</h3>');
    expect(html).toContain('<li>Ray tracing</li>');
    expect(html).toContain('<strong>Brand:</strong> Sony');
    expect(html).toContain('<strong>Model:</strong> CFI-1000');
    expect(html).toContain('<strong>Dimensions:</strong> L: 15 W: 10 H: 4 (inches)');
    expect(html).toContain("<h3>What's Included</h3>");
    expect(html).toContain('<li>Console</li>');
    
    // Should NOT contain things that were not provided
    expect(html).not.toContain('Warranty');
    expect(html).not.toContain('Certifications');
  });

  it('strips dangerous HTML tags (scripts, iframes, on-events)', () => {
    const product: ProductMaster = {
      id: '2',
      name: 'Hacked Product <script>alert(1)</script>',
      description: 'Description <iframe src="evil.com"></iframe> <p onclick="steal()">Click me</p>',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const html = buildHtmlDescription(product, { marketplace: 'ecommerce' });

    expect(html).not.toContain('<script>');
    expect(html).not.toContain('alert(1)');
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('evil.com');
    expect(html).not.toContain('onclick');
    expect(html).toContain('Click me'); // Text remains, onclick is stripped
  });

  it('handles Amazon specific strict tag stripping', () => {
    const product: ProductMaster = {
      id: '3',
      name: 'Amazon Product',
      description: '<table><tr><td>Data</td></tr></table> <strong>Bold</strong>',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const html = buildHtmlDescription(product, { marketplace: 'amazon' });

    // Amazon strips tables, keeps strong
    expect(html).not.toContain('<table>');
    expect(html).not.toContain('<tr>');
    expect(html).not.toContain('<td>');
    expect(html).toContain('Data'); // Text remains
    expect(html).toContain('<strong>Bold</strong>');
  });
});
