import { IProvider } from '../index';
import { UnifiedListing } from '@marketrank/types';
import { GoogleGenAI } from '@google/genai';
import { aiModelRegistry } from '../AIModelRegistry';

export class GeminiProvider implements IProvider {
  name = 'Gemini AI';
  private apiKey?: string;
  private ai?: GoogleGenAI;

  constructor(apiKey?: string) {
    this.apiKey = apiKey;
    if (apiKey) {
      try {
        this.ai = new GoogleGenAI({ apiKey });
      } catch (e) {
        console.error('Failed to initialize Gemini AI', e);
      }
    }
  }

  async isAvailable(): Promise<boolean> {
    return !!this.apiKey && !!this.ai;
  }

  async testConnection(): Promise<boolean> {
    if (!await this.isAvailable()) return false;
    return true;
  }

  private fallbackToLocalMode(listing: Partial<UnifiedListing>): { title: string; description: string } {
    return {
      title: `[LOCAL MODE] ${listing.title || 'Product'}`,
      description: `[LOCAL MODE] Basic description for ${listing.marketplace || 'Marketplace'}. (AI generation failed or unavailable).`
    };
  }

  async generateSeoOptimization(listing: Partial<UnifiedListing>): Promise<{ title: string; description: string }> {
    if (!this.ai) {
      // Rule 20: AI failures must automatically fall back to LOCAL MODE.
      return this.fallbackToLocalMode(listing);
    }

    try {
      const prompt = `
        You are an expert Ecommerce SEO Specialist for ${listing.marketplace || 'online marketplaces'}.
        Analyze the following listing data and rewrite the title and description to be highly optimized for search ranking and conversion.

        CRITICAL RULE (AI FACTUAL SAFETY):
        You must never invent materials, dimensions, weights, certifications, warranties, compatibility, package contents, origin, technical specifications, health claims, legal claims, performance claims, or seller guarantees.
        If required information is unknown, use: [PRODUCT INFORMATION REQUIRED]
        Never create fake facts merely to produce attractive SEO copy.
        
        Original Title: ${listing.title}
        Original Description: ${listing.description}
        Original Attributes: ${JSON.stringify(listing.attributes || {})}

        Return ONLY a raw JSON object with two keys: "title" and "description". Do not include markdown formatting or backticks.
      `;

      // Rule 20: Do not permanently hard-code one model. Use AIModelRegistry.
      const activeModel = aiModelRegistry.getActiveModel();

      const response = await this.ai.models.generateContent({
        model: activeModel,
        contents: prompt,
      });

      const text = response.text || '{}';
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanText);

      return {
        title: parsed.title || listing.title,
        description: parsed.description || listing.description
      };
    } catch (error) {
      console.error('Gemini Generation Error:', error);
      // Rule 20: AI failures must automatically fall back to LOCAL MODE.
      return this.fallbackToLocalMode(listing);
    }
  }
}
