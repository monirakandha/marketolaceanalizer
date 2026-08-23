import { ProductMaster } from '@marketrank/types';

export function generateDescriptionHtml(product: ProductMaster, _knownKeywords: string[] = []): string {
  let html = `<section class="product-description">\n`;

  // Title
  html += `  <h2>${product.name}</h2>\n`;

  // Overview / Description
  if (product.description) {
    html += `  <p>${product.description}</p>\n`;
  } else if (product.brand || product.category) {
    const brandStr = product.brand ? ` by ${product.brand}` : '';
    const catStr = product.category ? ` in ${product.category}` : '';
    html += `  <p>Discover the ${product.name}${brandStr}${catStr}.</p>\n`;
  }

  // Features
  if (product.features && product.features.length > 0) {
    html += `  <h3>Key Features</h3>\n  <ul>\n`;
    for (const feature of product.features) {
      html += `    <li>${feature}</li>\n`;
    }
    html += `  </ul>\n`;
  }

  // Specifications
  if (product.specifications && Object.keys(product.specifications).length > 0) {
    html += `  <h3>Specifications</h3>\n  <ul>\n`;
    for (const [key, value] of Object.entries(product.specifications)) {
      html += `    <li><strong>${key}:</strong> ${value}</li>\n`;
    }
    html += `  </ul>\n`;
  }

  // Compatibility
  if (product.compatibility && product.compatibility.length > 0) {
    html += `  <h3>Compatibility</h3>\n  <ul>\n`;
    for (const item of product.compatibility) {
      html += `    <li>${item}</li>\n`;
    }
    html += `  </ul>\n`;
  }

  // Package Contents
  if (product.packageContents && product.packageContents.length > 0) {
    html += `  <h3>Package Contents</h3>\n  <ul>\n`;
    for (const item of product.packageContents) {
      html += `    <li>${item}</li>\n`;
    }
    html += `  </ul>\n`;
  }

  html += `</section>`;

  return html;
}
