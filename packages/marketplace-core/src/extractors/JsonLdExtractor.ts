export class JsonLdExtractor {
  /**
   * Extract JSON-LD product data from a Document or a raw HTML string.
   */
  static extractProduct(source: Document | string): any | null {
    let doc: Document;

    if (typeof source === 'string') {
      const parser = new DOMParser();
      doc = parser.parseFromString(source, 'text/html');
    } else {
      doc = source;
    }

    const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
    
    for (let i = 0; i < scripts.length; i++) {
      try {
        const content = scripts[i].textContent?.trim() || '';
        if (!content) continue;

        const parsed = JSON.parse(content);
        const product = this.findProductNode(parsed);
        if (product) {
          return product;
        }
      } catch (e) {
        // Silently catch JSON parsing issues
      }
    }

    return null;
  }

  private static findProductNode(node: any): any | null {
    if (!node) return null;

    // Handle Array of objects
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = this.findProductNode(item);
        if (found) return found;
      }
      return null;
    }

    // Check if the node itself is @type Product
    if (
      node['@type'] === 'Product' ||
      (Array.isArray(node['@type']) && node['@type'].includes('Product'))
    ) {
      return node;
    }

    // Handle schema.org @graph
    if (node['@graph'] && Array.isArray(node['@graph'])) {
      for (const item of node['@graph']) {
        if (
          item['@type'] === 'Product' ||
          (Array.isArray(item['@type']) && item['@type'].includes('Product'))
        ) {
          return item;
        }
      }
    }

    return null;
  }
}
