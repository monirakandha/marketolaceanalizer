import { IProvider } from '../index';
import { UnifiedListing } from '@marketrank/types';
import { aiModelRegistry } from '../AIModelRegistry';

/**
 * OllamaProvider — Rule 20 (LOCAL MODE Fallback) & Rule 9 (FREE-FIRST)
 * Connects to a local Ollama instance (default: http://localhost:11434).
 */
export class OllamaProvider implements IProvider {
  name = 'Ollama AI (Local Mode)';
  private baseUrl: string;

  constructor(baseUrl: string = 'http://localhost:11434') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/version`, {
        method: 'GET',
        signal: AbortSignal.timeout(2000), // Quick timeout for local check
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    return this.isAvailable();
  }

  /**
   * Fetches the list of models currently installed in the local Ollama instance
   * and registers them in the AIModelRegistry.
   */
  async syncLocalModels(): Promise<void> {
    if (!await this.isAvailable()) return;

    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      if (!response.ok) return;

      const data = await response.json();
      if (data.models && Array.isArray(data.models)) {
        data.models.forEach((model: any) => {
          // Rule 9: Local models are always free
          aiModelRegistry.registerModel({ name: `ollama:${model.name}`, isFreeTierAvailable: true, contextWindow: 8192 });
        });
      }
    } catch (e) {
      console.error('Failed to sync Ollama models', e);
    }
  }

  private fallbackToLocalMode(listing: Partial<UnifiedListing>): { title: string; description: string } {
    return {
      title: `[SYSTEM FALLBACK] ${listing.title || 'Product'}`,
      description: `[SYSTEM FALLBACK] Local AI generation failed. Basic description for ${listing.marketplace || 'Marketplace'}.`
    };
  }

  async generateSeoOptimization(listing: Partial<UnifiedListing>): Promise<{ title: string; description: string }> {
    if (!await this.isAvailable()) {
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

      // Extract the bare model name if it's prefixed with 'ollama:'
      let activeModel = aiModelRegistry.getActiveModel();
      if (activeModel.startsWith('ollama:')) {
        activeModel = activeModel.replace('ollama:', '');
      } else {
        // Fallback to a common local model if registry has a cloud model active
        activeModel = 'llama3';
      }

      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: activeModel,
          prompt: prompt,
          stream: false,
          format: 'json' // Ollama supports JSON mode natively
        })
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status}`);
      }

      const data = await response.json();
      const text = data.response || '{}';
      const parsed = JSON.parse(text);

      return {
        title: parsed.title || listing.title,
        description: parsed.description || listing.description
      };
    } catch (error) {
      console.error('Ollama Generation Error:', error);
      return this.fallbackToLocalMode(listing);
    }
  }
}
