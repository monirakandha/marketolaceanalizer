import { describe, it, expect } from 'vitest';
import { 
  tokenize, 
  filterStopwords, 
  stemTokens, 
  generateNGrams, 
  calculateTfIdf,
  calculateJaccardSimilarity,
  calculateCosineSimilarity,
  calculateEditDistance,
  calculateReadability,
  generateLongTailCombinations
} from '../keyword-engine';

describe('Keyword Engine', () => {
  describe('tokenize', () => {
    it('preserves SKUs and measurements', () => {
      const text = "Sony PlayStation 5 Console CFI-1000 2.4GHz 1/4";
      const tokens = tokenize(text);
      expect(tokens).toContain('playstation');
      expect(tokens).toContain('cfi-1000');
      expect(tokens).toContain('2.4ghz');
      expect(tokens).toContain('1/4');
    });

    it('returns empty array for empty string', () => {
      expect(tokenize('')).toEqual([]);
    });
  });

  describe('filterStopwords', () => {
    it('removes common stopwords', () => {
      const tokens = ['the', 'quick', 'brown', 'fox', 'jumps', 'over', 'the', 'lazy', 'dog'];
      const filtered = filterStopwords(tokens);
      expect(filtered).not.toContain('the');
      expect(filtered).not.toContain('over');
      expect(filtered).toContain('quick');
    });
  });

  describe('stemTokens', () => {
    it('stems regular words but preserves identifiers', () => {
      const tokens = ['running', 'jumps', 'cfi-1000', '2.4ghz', 'usb-c'];
      const stemmed = stemTokens(tokens);
      expect(stemmed[0]).toBe('run');
      expect(stemmed[1]).toBe('jump');
      expect(stemmed).toContain('cfi-1000');
      expect(stemmed).toContain('2.4ghz');
      expect(stemmed).toContain('usb-c');
    });
  });

  describe('generateNGrams', () => {
    it('generates correct n-grams', () => {
      const tokens = ['quick', 'brown', 'fox'];
      const ngrams = generateNGrams(tokens, 1, 3);
      expect(ngrams).toContain('quick');
      expect(ngrams).toContain('quick brown');
      expect(ngrams).toContain('quick brown fox');
    });
  });

  describe('calculateTfIdf', () => {
    it('calculates TF-IDF correctly', () => {
      const docs = ['the quick brown fox', 'the lazy dog', 'the quick red fox'];
      const scoreQuick = calculateTfIdf(docs, 'quick');
      const scoreLazy = calculateTfIdf(docs, 'lazy');
      const scoreZebra = calculateTfIdf(docs, 'zebra');
      
      expect(scoreQuick).toBeGreaterThan(0);
      expect(scoreLazy).toBeGreaterThan(0);
      expect(scoreZebra).toBe(0);
    });
  });

  describe('Similarity Metrics', () => {
    it('calculates Jaccard Similarity', () => {
      const setA = ['a', 'b', 'c'];
      const setB = ['b', 'c', 'd'];
      const similarity = calculateJaccardSimilarity(setA, setB);
      expect(similarity).toBeCloseTo(0.5); // Intersection (2) / Union (4)
    });

    it('calculates Cosine Similarity', () => {
      const docA = 'the quick brown fox';
      const docB = 'the quick fox';
      const similarity = calculateCosineSimilarity(docA, docB);
      expect(similarity).toBeGreaterThan(0);
      expect(similarity).toBeLessThan(1);
      
      const exact = calculateCosineSimilarity('hello world', 'hello world');
      expect(exact).toBeCloseTo(1);
    });

    it('calculates Edit Distance', () => {
      const distance = calculateEditDistance('kitten', 'sitting');
      expect(distance).toBe(3);
    });
  });

  describe('calculateReadability', () => {
    it('returns higher score for easy text', () => {
      const easyScore = calculateReadability('The cat sat on the mat. It was a good cat.');
      expect(easyScore).toBeGreaterThan(50);
    });

    it('returns lower score for complex text', () => {
      const hardScore = calculateReadability('The juxtaposition of macroscopic observations with microscopic quantum phenomena elucidates the inherent complexity of the universe.');
      expect(hardScore).toBeLessThan(50);
    });
  });

  describe('generateLongTailCombinations', () => {
    it('generates non-hallucinated long tail keywords', () => {
      const base = 'mouse';
      const attrs = ['wireless', 'silent'];
      const contexts = ['office', 'laptop'];
      
      const results = generateLongTailCombinations(base, attrs, contexts);
      
      expect(results).toContain('mouse for office');
      expect(results).toContain('wireless mouse');
      expect(results).toContain('silent wireless mouse');
      expect(results).toContain('wireless mouse for laptop');
      expect(results).toContain('what is the best mouse');
    });
  });
});
