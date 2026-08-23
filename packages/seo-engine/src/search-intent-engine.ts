export type SearchIntent = 
  | 'Informational' 
  | 'Navigational' 
  | 'Commercial Investigation' 
  | 'Transactional' 
  | 'Product-Specific' 
  | 'Comparison' 
  | 'Compatibility' 
  | 'Problem/Solution';

export interface IntentClassification {
  phrase: string;
  intent: SearchIntent;
  confidence: number;
  signals: string[];
}

export interface IntentEngineProvider {
  classify(phrase: string): Promise<IntentClassification>;
  classifyBatch(phrases: string[]): Promise<IntentClassification[]>;
}

export class LocalSearchIntentEngine implements IntentEngineProvider {
  async classify(phrase: string): Promise<IntentClassification> {
    return this.classifySync(phrase);
  }

  async classifyBatch(phrases: string[]): Promise<IntentClassification[]> {
    return phrases.map(p => this.classifySync(p));
  }

  public classifySync(phrase: string): IntentClassification {
    const text = phrase.toLowerCase();
    
    // Deterministic Signal Dictionaries
    const signals = {
      informational: ['how to', 'what is', 'guide', 'tutorial', 'way to', 'learn', 'examples', 'meaning'],
      transactional: ['buy', 'cheap', 'price', 'discount', 'coupon', 'sale', 'order', 'purchase', 'for sale'],
      commercial: ['best', 'top', 'review', 'vs', 'versus', 'compare', 'comparison'],
      compatibility: ['for', 'compatible with', 'fits', 'replacement for', 'works with'],
      problemSolution: ['fix', 'repair', 'broken', 'solve', 'prevent', 'stop', 'protect'],
      productSpecific: ['model', 'size', 'inch', 'mm', 'gb', 'tb', 'hz', 'v', 'w', 'mah'],
      navigational: ['login', 'brand', 'official']
    };

    let matchedIntent: SearchIntent = 'Informational'; // Default fallback
    let confidence = 50;
    const foundSignals: string[] = [];

    // Check Problem/Solution
    if (signals.problemSolution.some(s => text.includes(s))) {
      matchedIntent = 'Problem/Solution';
      confidence = 85;
      foundSignals.push(...signals.problemSolution.filter(s => text.includes(s)));
    }
    // Check Compatibility
    else if (signals.compatibility.some(s => text.includes(s))) {
      matchedIntent = 'Compatibility';
      confidence = 90;
      foundSignals.push(...signals.compatibility.filter(s => text.includes(s)));
    }
    // Check Transactional
    else if (signals.transactional.some(s => text.includes(s))) {
      matchedIntent = 'Transactional';
      confidence = 90;
      foundSignals.push(...signals.transactional.filter(s => text.includes(s)));
    }
    // Check Comparison / Commercial Investigation
    else if (signals.commercial.some(s => text.includes(s))) {
      if (text.includes('vs') || text.includes('compare')) {
        matchedIntent = 'Comparison';
        confidence = 95;
      } else {
        matchedIntent = 'Commercial Investigation';
        confidence = 80;
      }
      foundSignals.push(...signals.commercial.filter(s => text.includes(s)));
    }
    // Check Product-Specific
    else if (signals.productSpecific.some(s => text.split(' ').some(word => word.endsWith(s) || word === s)) || /\d+[a-z]+/.test(text)) {
      matchedIntent = 'Product-Specific';
      confidence = 75;
      foundSignals.push('Product specifier detected');
    }
    // Check Informational
    else if (signals.informational.some(s => text.includes(s))) {
      matchedIntent = 'Informational';
      confidence = 85;
      foundSignals.push(...signals.informational.filter(s => text.includes(s)));
    }

    // Adjust confidence based on length (shorter phrases are harder to classify deterministically)
    const words = text.split(' ').length;
    if (words === 1) {
      confidence -= 20; // Single words are very ambiguous
      if (matchedIntent === 'Informational') {
        matchedIntent = 'Navigational'; // Often single words are just category/navigational browsing
        foundSignals.push('Single word query');
      }
    } else if (words > 4) {
      confidence += 10; // Long-tail usually explicitly states intent
    }

    // Cap confidence
    confidence = Math.min(100, Math.max(0, confidence));

    return {
      phrase,
      intent: matchedIntent,
      confidence,
      signals: foundSignals
    };
  }
}
