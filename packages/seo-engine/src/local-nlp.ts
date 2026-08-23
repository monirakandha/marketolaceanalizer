// Zero-dependency Local Text Intelligence Module

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by",
  "for", "if", "in", "into", "is", "it",
  "no", "not", "of", "on", "or", "such",
  "that", "the", "their", "then", "there", "these",
  "they", "this", "to", "was", "will", "with"
]);

/**
 * Tokenize a string into an array of lowercase words, stripping punctuation.
 */
export function tokenize(text: string): string[] {
  if (!text) return [];
  // Match contiguous letters, numbers, and intra-word hyphens
  const matches = text.toLowerCase().match(/[\w\-]+/g);
  return matches ? matches : [];
}

/**
 * Remove common English stopwords from a token array.
 */
export function removeStopwords(tokens: string[]): string[] {
  return tokens.filter(t => !STOPWORDS.has(t));
}

/**
 * Lightweight ecommerce stemmer.
 * Strips common plurals and verb endings ('s', 'es', 'ing', 'ed')
 * This is NOT a full Porter stemmer, but optimized for speed and product queries.
 */
export function lightEcommerceStemmer(token: string): string {
  if (token.length < 4) return token; // Don't stem very short words
  
  if (token.endsWith('ies')) return token.slice(0, -3) + 'y';
  if (token.endsWith('es') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
  if (token.endsWith('ed') && token.length > 4) return token.slice(0, -2);
  
  return token;
}

export function stemTokens(tokens: string[]): string[] {
  return tokens.map(lightEcommerceStemmer);
}

/**
 * Extract N-grams from an array of tokens.
 */
export function getNgrams(tokens: string[], n: number): string[] {
  const ngrams: string[] = [];
  if (tokens.length < n) return ngrams;
  
  for (let i = 0; i <= tokens.length - n; i++) {
    ngrams.push(tokens.slice(i, i + n).join(' '));
  }
  return ngrams;
}

/**
 * Calculate Jaccard Similarity between two sets of strings.
 * Returns a value between 0.0 and 1.0.
 */
export function jaccardSimilarity(setA: Set<string> | string[], setB: Set<string> | string[]): number {
  const sA = Array.isArray(setA) ? new Set(setA) : setA;
  const sB = Array.isArray(setB) ? new Set(setB) : setB;
  
  if (sA.size === 0 && sB.size === 0) return 1.0;
  if (sA.size === 0 || sB.size === 0) return 0.0;
  
  let intersectionCount = 0;
  for (const item of sA) {
    if (sB.has(item)) intersectionCount++;
  }
  
  const unionCount = sA.size + sB.size - intersectionCount;
  return intersectionCount / unionCount;
}

/**
 * Levenshtein Edit Distance (dynamic programming).
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(0));

  for (let i = 0; i <= a.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= b.length; j++) matrix[j][0] = j;

  for (let j = 1; j <= b.length; j++) {
    for (let i = 1; i <= a.length; i++) {
      const indicator = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1, // deletion
        matrix[j - 1][i] + 1, // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Fuzzy matching: Returns a similarity score (0.0 to 1.0) based on Levenshtein distance.
 */
export function fuzzyMatchScore(a: string, b: string): number {
  const distance = levenshteinDistance(a.toLowerCase(), b.toLowerCase());
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1.0;
  return 1.0 - (distance / maxLen);
}

/**
 * Calculate Term Frequency (TF).
 */
export function calculateTF(term: string, tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const count = tokens.filter(t => t === term).length;
  return count / tokens.length;
}

/**
 * Calculate Inverse Document Frequency (IDF).
 * corpusTokens is an array of documents (each document is an array of tokens).
 */
export function calculateIDF(term: string, corpusTokens: string[][]): number {
  if (corpusTokens.length === 0) return 0;
  let docCountWithTerm = 0;
  for (const doc of corpusTokens) {
    if (doc.includes(term)) {
      docCountWithTerm++;
    }
  }
  if (docCountWithTerm === 0) return 0; // Prevent Infinity
  return Math.log(corpusTokens.length / docCountWithTerm);
}

/**
 * Calculate TF-IDF for a term in a document against a corpus.
 */
export function calculateTfIdf(term: string, documentTokens: string[], corpusTokens: string[][]): number {
  const tf = calculateTF(term, documentTokens);
  const idf = calculateIDF(term, corpusTokens);
  return tf * idf;
}

/**
 * Cosine Similarity between two text strings based on term frequency.
 */
export function cosineSimilarity(textA: string, textB: string): number {
  const tokensA = removeStopwords(tokenize(textA));
  const tokensB = removeStopwords(tokenize(textB));
  
  const allTokens = new Set([...tokensA, ...tokensB]);
  
  const vecA: number[] = [];
  const vecB: number[] = [];
  
  allTokens.forEach(token => {
    vecA.push(tokensA.filter(t => t === token).length);
    vecB.push(tokensB.filter(t => t === token).length);
  });
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Rough Flesch Reading Ease approximation.
 * Higher score = easier to read.
 */
export function calculateReadability(text: string): number {
  if (!text.trim()) return 0;
  
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length || 1;
  const words = tokenize(text);
  
  if (words.length === 0) return 0;

  // Very rough syllable counting heuristic for fast local execution
  const countSyllables = (word: string) => {
    let w = word.toLowerCase();
    if (w.length <= 3) return 1;
    w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    w = w.replace(/^y/, '');
    const syllables = w.match(/[aeiouy]{1,2}/g);
    return syllables ? syllables.length : 1;
  };

  const totalSyllables = words.reduce((acc, word) => acc + countSyllables(word), 0);
  
  const score = 206.835 - (1.015 * (words.length / sentences)) - (84.6 * (totalSyllables / words.length));
  
  return Math.max(0, Math.min(100, score)); // Clamp 0-100
}
