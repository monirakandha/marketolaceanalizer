import { ProductMaster } from '@marketrank/types';

export interface DescriptionBuilderOptions {
  marketplace: string;
  includeFaq?: boolean;
  includeConfidence?: boolean;
}

/**
 * Strict HTML tags allowed in the final output.
 */
const ALLOWED_TAGS = ['h2', 'h3', 'p', 'ul', 'li', 'strong', 'table', 'tr', 'td', 'th', 'tbody', 'thead', 'br'];

/**
 * Strips all HTML tags except those in the allowed list, and completely removes scripts/iframes.
 */
function sanitizeHtml(html: string, marketplace: string): string {
  // 1. Completely remove dangerous tags and their content
  let clean = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  clean = clean.replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '');
  clean = clean.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');

  // 2. Remove all inline event handlers (on...)
  clean = clean.replace(/ on\w+="[^"]*"/gi, '');
  clean = clean.replace(/ on\w+='[^']*'/gi, '');

  // 3. Marketplace specific aggressive stripping
  if (marketplace.toLowerCase() === 'amazon') {
    // Amazon officially supports very little HTML in standard descriptions, often just <br> and <p>.
    // However, A+ content is different. We assume standard description here.
    // We'll strip everything except p, br, ul, li, strong.
    const amzAllowed = ['p', 'br', 'ul', 'li', 'strong', 'b'];
    clean = clean.replace(/<\/?([a-z][a-z0-9]*)\b[^>]*>/gi, (match, p1) => {
      return amzAllowed.includes(p1.toLowerCase()) ? match : '';
    });
  } else {
    // Standard strict allowed list
    clean = clean.replace(/<\/?([a-z][a-z0-9]*)\b[^>]*>/gi, (match, p1) => {
      return ALLOWED_TAGS.includes(p1.toLowerCase()) ? match : '';
    });
  }

  return clean.trim();
}

/**
 * Safely constructs an HTML section if the data array/string is valid and non-empty.
 */
function buildSection(title: string, content: string | string[], tag: 'p' | 'ul' = 'p'): string {
  if (!content || (Array.isArray(content) && content.length === 0)) return '';
  
  let section = `<h3>${title}</h3>\n`;
  if (tag === 'p') {
    section += `<p>${content}</p>\n`;
  } else if (tag === 'ul' && Array.isArray(content)) {
    section += `<ul>\n`;
    content.forEach(item => {
      section += `  <li>${item}</li>\n`;
    });
    section += `</ul>\n`;
  }
  return section;
}

/**
 * Builds an SEO-optimized, clean HTML description strictly from known ProductMaster facts.
 * NEVER hallucinates fake certifications, warranties, or specs.
 */
export function buildHtmlDescription(product: ProductMaster, options: DescriptionBuilderOptions): string {
  let html = `<h2>${product.name || 'Product Overview'}</h2>\n`;
  
  // 1. Product Overview
  if (product.description) {
    html += `<p>${product.description}</p>\n`;
  }

  // 2. Key Benefits & Features
  if (product.benefits && product.benefits.length > 0) {
    html += buildSection('Key Benefits', product.benefits, 'ul');
  } else if (product.features && product.features.length > 0) {
    html += buildSection('Key Features', product.features, 'ul');
  }

  // 3. Specifications / Dimensions / Materials
  const specs: string[] = [];
  if (product.brand) specs.push(`<strong>Brand:</strong> ${product.brand}`);
  if (product.model) specs.push(`<strong>Model:</strong> ${product.model}`);
  if (product.materials && product.materials.length > 0) specs.push(`<strong>Materials:</strong> ${product.materials.join(', ')}`);
  
  // Dimensions
  if (product.dimensions) {
    const dimStr = [
      product.dimensions.length ? `L: ${product.dimensions.length}` : null,
      product.dimensions.width ? `W: ${product.dimensions.width}` : null,
      product.dimensions.height ? `H: ${product.dimensions.height}` : null,
      product.dimensions.unit ? `(${product.dimensions.unit})` : null
    ].filter(Boolean).join(' ');
    if (dimStr.length > 0) {
      specs.push(`<strong>Dimensions:</strong> ${dimStr}`);
    }
  }

  if (product.weight) {
    specs.push(`<strong>Weight:</strong> ${product.weight.value} ${product.weight.unit}`);
  }
  
  if (specs.length > 0) {
    html += buildSection('Specifications', specs, 'ul');
  }

  // 4. Compatibility
  if (product.compatibility && product.compatibility.length > 0) {
    html += buildSection('Compatibility', product.compatibility, 'ul');
  }

  // 5. What's Included
  if (product.packageContents && product.packageContents.length > 0) {
    html += buildSection("What's Included", product.packageContents, 'ul');
  }

  // 6. Certifications & Warranty (ONLY if factual)
  const trustFactors: string[] = [];
  if (product.certifications && product.certifications.length > 0) {
    trustFactors.push(`<strong>Certifications:</strong> ${product.certifications.join(', ')}`);
  }
  if (product.warranty) {
    trustFactors.push(`<strong>Warranty:</strong> ${product.warranty}`);
  }
  if (product.countryOfOrigin) {
    trustFactors.push(`<strong>Origin:</strong> Made in ${product.countryOfOrigin}`);
  }

  if (options.includeConfidence !== false && trustFactors.length > 0) {
    html += buildSection('Buyer Confidence', trustFactors, 'ul');
  }

  return sanitizeHtml(html, options.marketplace);
}
