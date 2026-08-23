import { ProductMaster, DiscoveredCompetitor } from '@marketrank/types';

export function generateSeoPrompt(
  product: ProductMaster,
  targetKeywords: string[],
  competitors: DiscoveredCompetitor[] = []
): string {
  let prompt = `You are an expert e-commerce SEO copywriter. I need you to write a highly optimized marketplace listing for the following product:\n\n`;

  prompt += `=== PRODUCT FACTS ===\n`;
  prompt += `Name: ${product.name}\n`;
  if (product.brand) prompt += `Brand: ${product.brand}\n`;
  if (product.category) prompt += `Category: ${product.category}\n`;
  if (product.features && product.features.length > 0) {
    prompt += `Features:\n${product.features.map(f => `- ${f}`).join('\n')}\n`;
  }
  if (product.benefits && product.benefits.length > 0) {
    prompt += `Benefits:\n${product.benefits.map(b => `- ${b}`).join('\n')}\n`;
  }
  prompt += `\n`;

  prompt += `=== TARGET KEYWORDS ===\n`;
  prompt += `Please integrate these keywords naturally into the title, bullet points, and description. Prioritize exact matches where it reads naturally:\n`;
  prompt += `${targetKeywords.join(', ')}\n\n`;

  if (competitors.length > 0) {
    prompt += `=== COMPETITOR CONTEXT ===\n`;
    prompt += `Here are some competitor titles for context on what currently ranks well:\n`;
    for (const comp of competitors.slice(0, 5)) {
      prompt += `- ${comp.listing.title}\n`;
    }
    prompt += `\n`;
  }

  prompt += `=== INSTRUCTIONS ===\n`;
  prompt += `1. Title: Create a compelling, click-optimized title (under 200 characters). Put the most important keywords first.\n`;
  prompt += `2. Bullet Points: Write 5 benefit-driven bullet points that highlight the key features and solve buyer problems.\n`;
  prompt += `3. Description: Write a detailed, scannable product description using HTML formatting (<h2>, <ul>, <p>).\n`;
  prompt += `4. Constraints: Do NOT invent any facts, materials, dimensions, or features not provided in the PRODUCT FACTS section. If a detail is missing, leave it out.\n`;

  return prompt;
}
