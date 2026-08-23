export interface AIModelConfig {
  name: string;
  isFreeTierAvailable: boolean;
  contextWindow: number;
}

export class AIModelRegistry {
  private models: Map<string, AIModelConfig> = new Map();
  private activeModelName: string | null = null;

  constructor() {
    // Register known models. This can be extended at runtime.
    this.registerModel({ name: 'gemini-1.5-flash', isFreeTierAvailable: true, contextWindow: 1048576 });
    this.registerModel({ name: 'gemini-1.5-pro', isFreeTierAvailable: false, contextWindow: 2097152 });
    this.registerModel({ name: 'gemini-2.0-flash', isFreeTierAvailable: true, contextWindow: 1048576 });
    this.registerModel({ name: 'gemini-2.0-pro-exp', isFreeTierAvailable: false, contextWindow: 2097152 });
    this.registerModel({ name: 'gemini-1.5-flash-8b', isFreeTierAvailable: true, contextWindow: 1048576 });
    
    // Default to a model that supports free-tier
    this.activeModelName = 'gemini-1.5-flash';
  }

  registerModel(config: AIModelConfig) {
    this.models.set(config.name, config);
  }

  setActiveModel(modelName: string) {
    if (!this.models.has(modelName)) {
      console.warn(`Model ${modelName} is not in the registry, but setting it as active anyway.`);
      this.models.set(modelName, { name: modelName, isFreeTierAvailable: false, contextWindow: 8192 });
    }
    this.activeModelName = modelName;
  }

  getActiveModel(): string {
    return this.activeModelName || 'gemini-1.5-flash';
  }

  isFreeTier(modelName: string): boolean {
    return this.models.get(modelName)?.isFreeTierAvailable ?? false;
  }
}

// Singleton instance for runtime usage
export const aiModelRegistry = new AIModelRegistry();
