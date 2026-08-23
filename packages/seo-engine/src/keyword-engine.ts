import natural from 'natural';
import { removeStopwords } from 'stopword';
import { Keyword } from '@marketrank/types';

/**
 * Cleans, lowercases, and tokenizes text, preserving identifiers like SKUs and measurements.
 */
export function tokenize(text: string): string[] {
  if (!text) return [];
  // Custom regex to preserve SKUs, measurements, model numbers, etc.
  // Allows hyphens, periods, and slashes inside alphanumeric sequences (e.g. USB-C, 2.4GHz, 1/4)
  const regex = /[a-zA-Z0-9]+(?:[-./][a-zA-Z0-9]+)*/g;
  const matches = text.match(regex);
  if (!matches) return [];
  
  return matches.map(m => m.toLowerCase());
}

/**
 * Removes common English stopwords from a list of tokens.
 */
export function filterStopwords(tokens: string[]): string[] {
  return removeStopwords(tokens);
}

/**
 * Applies Porter Stemming safely. Prevents over-normalization of identifiers.
 */
export function stemTokens(tokens: string[]): string[] {
  return tokens.map(token => {
    // Preserve SKUs, models, measurements, and tech abbreviations (do not stem if it has numbers/symbols)
    if (/[0-9-./]/.test(token) || token.length <= 3) {
      return token;
    }
    return natural.PorterStemmer.stem(token);
  });
}

/**
 * Generates n-grams from a list of tokens.
 * By default generates unigrams through 5-grams.
 */
export function generateNGrams(tokens: string[], min: number = 1, max: number = 5): string[] {
  const results: string[] = [];
  for (let n = min; n <= max; n++) {
    const ngrams = natural.NGrams.ngrams(tokens, n);
    ngrams.forEach(gram => {
      results.push(gram.join(' '));
    });
  }
  return results;
}

/**
 * Calculates TF-IDF score for a query against a set of documents.
 * Returns the highest score found among the documents.
 */
export function calculateTfIdf(documents: string[], query: string): number {
  const tfidf = new natural.TfIdf();
  documents.forEach(doc => tfidf.addDocument(doc));
  
  let maxScore = 0;
  tfidf.tfidfs(query, (_i, measure) => {
    if (measure > maxScore) {
      maxScore = measure;
    }
  });
  
  return maxScore;
}

/**
 * Computes Jaccard Similarity between two sets of tokens.
 * Range: 0 (no overlap) to 1 (exact match).
 */
export function calculateJaccardSimilarity(setA: string[], setB: string[]): number {
  const set1 = new Set(setA);
  const set2 = new Set(setB);
  
  let intersection = 0;
  for (const item of set1) {
    if (set2.has(item)) intersection++;
  }
  
  const union = set1.size + set2.size - intersection;
  if (union === 0) return 0;
  
  return intersection / union;
}

/**
 * Computes cosine similarity between two strings based on word frequency.
 */
export function calculateCosineSimilarity(docA: string, docB: string): number {
  const tokensA = tokenize(docA);
  const tokensB = tokenize(docB);
  
  const allTokens = Array.from(new Set([...tokensA, ...tokensB]));
  
  const freqA: Record<string, number> = {};
  const freqB: Record<string, number> = {};
  
  tokensA.forEach(t => freqA[t] = (freqA[t] || 0) + 1);
  tokensB.forEach(t => freqB[t] = (freqB[t] || 0) + 1);
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  allTokens.forEach(t => {
    const valA = freqA[t] || 0;
    const valB = freqB[t] || 0;
    dotProduct += valA * valB;
    normA += valA * valA;
    normB += valB * valB;
  });
  
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Calculates Levenshtein edit distance between two strings.
 * Returns the raw distance (lower is better, 0 is exact match).
 */
export function calculateEditDistance(str1: string, str2: string): number {
  // Add defensive typing as natural is typed loosely in some definitions
  const levenshtein = natural.LevenshteinDistance as (s1: string, s2: string, options?: any) => number;
  return levenshtein(str1.toLowerCase(), str2.toLowerCase());
}

/**
 * Calculates a basic readability score based on Flesch-Kincaid formula approximations.
 * Lower score = harder to read. Higher score = easier to read.
 */
export function calculateReadability(text: string): number {
  if (!text || text.trim().length === 0) return 0;
  
  const words = tokenize(text);
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  
  if (words.length === 0 || sentences.length === 0) return 0;
  
  // Approximate syllable count (vowel groups)
  const countSyllables = (word: string) => {
    word = word.toLowerCase();
    if (word.length <= 3) return 1;
    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    word = word.replace(/^y/, '');
    const match = word.match(/[aeiouy]{1,2}/g);
    return match ? match.length : 1;
  };
  
  let totalSyllables = 0;
  words.forEach(w => {
    totalSyllables += countSyllables(w);
  });
  
  // Flesch Reading Ease
  // 206.835 - 1.015 * (total_words / total_sentences) - 84.6 * (total_syllables / total_words)
  const score = 206.835 - 1.015 * (words.length / sentences.length) - 84.6 * (totalSyllables / words.length);
  
  return Math.max(0, Math.min(100, score)); // Clamp between 0 and 100
}

/**
 * Merges an array of Keyword objects, deduplicating them based on their normalizedKeyword.
 * Combines arrays (sources, intent, types) and prioritizes the highest scoring metrics.
 */
export function mergeKeywords(keywords: Keyword[]): Keyword[] {
  const mergedMap = new Map<string, Keyword>();

  for (const kw of keywords) {
    const key = kw.normalizedKeyword || kw.keyword.toLowerCase();

    if (!mergedMap.has(key)) {
      // Clone it to prevent mutating the original input
      mergedMap.set(key, { ...kw, types: [...(kw.types || [])], intent: [...(kw.intent || [])], sources: [...(kw.sources || [])] });
    } else {
      const existing = mergedMap.get(key)!;

      // Merge arrays (Set deduplication)
      existing.sources = Array.from(new Set([...existing.sources, ...(kw.sources || [])]));
      existing.intent = Array.from(new Set([...existing.intent, ...(kw.intent || [])]));
      existing.types = Array.from(new Set([...existing.types, ...(kw.types || [])]));

      // Merge metrics (keep highest/best values)
      if (kw.googleSearchVolume != null) {
        existing.googleSearchVolume = Math.max(existing.googleSearchVolume || 0, kw.googleSearchVolume);
      }
      
      if (kw.relevanceScore != null) {
        existing.relevanceScore = Math.max(existing.relevanceScore || 0, kw.relevanceScore);
      }
      
      if (kw.opportunityScore != null) {
        existing.opportunityScore = Math.max(existing.opportunityScore || 0, kw.opportunityScore);
      }
      
      if (kw.competitionScore != null) {
        // Competition might be lower is better or higher is better depending on context,
        // but typically we preserve the maximum known competition level.
        existing.competitionScore = Math.max(existing.competitionScore || 0, kw.competitionScore);
      }

      if (kw.trendScore != null) {
        existing.trendScore = Math.max(existing.trendScore || 0, kw.trendScore);
      }

      // Merge Booleans (OR logic)
      existing.titlePresence = existing.titlePresence || kw.titlePresence;
      existing.descriptionPresence = existing.descriptionPresence || kw.descriptionPresence;
      existing.attributePresence = existing.attributePresence || kw.attributePresence;
      
      // Update competitor frequency
      if (kw.competitorFrequency != null) {
        existing.competitorFrequency = (existing.competitorFrequency || 0) + kw.competitorFrequency;
      }
    }
  }

  return Array.from(mergedMap.values());
}

/**
 * Generates semantically valid local long-tail combinations from product facts without using AI.
 * 
 * @param baseProduct The core product term (e.g. "wireless mouse")
 * @param attributes List of modifier attributes (e.g. ["rechargeable", "silent", "Bluetooth"])
 * @param contexts List of contexts or audiences (e.g. ["laptop", "office"])
 * @returns An array of generated string keywords
 */
export function generateLongTailCombinations(baseProduct: string, attributes: string[], contexts: string[]): string[] {
  const results = new Set<string>();
  
  if (!baseProduct) return [];
  const base = baseProduct.trim().toLowerCase();
  
  // 1. Base + Context (e.g. "wireless mouse for laptop")
  contexts.forEach(ctx => {
    if (ctx.trim()) {
      results.add(`${base} for ${ctx.trim().toLowerCase()}`);
    }
  });

  // 2. Single Attribute + Base (e.g. "silent wireless mouse")
  // and Single Attribute + Base + Context
  attributes.forEach(attr => {
    const a = attr.trim().toLowerCase();
    if (a) {
      results.add(`${a} ${base}`);
      
      contexts.forEach(ctx => {
        if (ctx.trim()) {
          results.add(`${a} ${base} for ${ctx.trim().toLowerCase()}`);
        }
      });
    }
  });

  // 3. Double Attributes + Base (e.g. "silent rechargeable wireless mouse")
  // We cap at 2 attributes to prevent nonsense salad, and ensure they are different.
  for (let i = 0; i < attributes.length; i++) {
    for (let j = 0; j < attributes.length; j++) {
      if (i !== j) {
        const a1 = attributes[i].trim().toLowerCase();
        const a2 = attributes[j].trim().toLowerCase();
        if (a1 && a2) {
          results.add(`${a1} ${a2} ${base}`);
        }
      }
    }
  }

  // 4. Questions (Rule 14)
  const questionPrefixes = ['what is the best', 'how to use', 'is', 'does'];
  questionPrefixes.forEach(q => {
    results.add(`${q} ${base}`);
    attributes.slice(0, 3).forEach(attr => {
      results.add(`${q} ${attr.trim().toLowerCase()} ${base}`);
    });
  });

  return Array.from(results);
}
