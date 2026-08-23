import { describe, it, expect } from 'vitest';
import { generateDescriptionHtml } from '../html-generator';
import { ProductMaster } from '@marketrank/types';

describe('generateDescriptionHtml', () => {
  it('generates basic html with title and fallback description', () => {
    const product: ProductMaster = {
      id: 'p1',
      name: 'Test Product',
      brand: 'TestBrand',
      category: 'Electronics',
      createdAt: '',
      updatedAt: ''
    };

    const html = generateDescriptionHtml(product);
    expect(html).toContain('<h2>Test Product</h2>');
    expect(html).toContain('<p>Discover the Test Product by TestBrand in Electronics.</p>');
    expect(html).not.toContain('<h3>Key Features</h3>');
  });

  it('includes custom description', () => {
    const product: ProductMaster = {
      id: 'p1',
      name: 'Test Product',
      description: 'Custom description text.',
      createdAt: '',
      updatedAt: ''
    };

    const html = generateDescriptionHtml(product);
    expect(html).toContain('<p>Custom description text.</p>');
  });

  it('includes features', () => {
    const product: ProductMaster = {
      id: 'p1',
      name: 'Test Product',
      features: ['Feature 1', 'Feature 2'],
      createdAt: '',
      updatedAt: ''
    };

    const html = generateDescriptionHtml(product);
    expect(html).toContain('<h3>Key Features</h3>');
    expect(html).toContain('<li>Feature 1</li>');
    expect(html).toContain('<li>Feature 2</li>');
  });

  it('includes specifications', () => {
    const product: ProductMaster = {
      id: 'p1',
      name: 'Test Product',
      specifications: { Color: 'Red', Weight: '2kg' },
      createdAt: '',
      updatedAt: ''
    };

    const html = generateDescriptionHtml(product);
    expect(html).toContain('<h3>Specifications</h3>');
    expect(html).toContain('<li><strong>Color:</strong> Red</li>');
    expect(html).toContain('<li><strong>Weight:</strong> 2kg</li>');
  });

  it('includes compatibility and package contents', () => {
    const product: ProductMaster = {
      id: 'p1',
      name: 'Test Product',
      compatibility: ['Device A', 'Device B'],
      packageContents: ['Manual', 'Cable'],
      createdAt: '',
      updatedAt: ''
    };

    const html = generateDescriptionHtml(product);
    expect(html).toContain('<h3>Compatibility</h3>');
    expect(html).toContain('<li>Device A</li>');
    expect(html).toContain('<h3>Package Contents</h3>');
    expect(html).toContain('<li>Cable</li>');
  });
});
