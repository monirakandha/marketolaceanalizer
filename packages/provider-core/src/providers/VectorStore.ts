export interface VectorDocument {
  id: string;
  text: string;
  metadata?: Record<string, any>;
  embedding?: number[]; // Populated if an embedding provider is used
}

export interface SearchResult extends VectorDocument {
  score: number; // Similarity score (0 to 1)
}

export interface IVectorStore {
  /**
   * Insert or update documents in the vector store.
   */
  upsert(documents: VectorDocument[]): Promise<void>;

  /**
   * Search for similar documents using a text query.
   */
  search(query: string, topK?: number): Promise<SearchResult[]>;

  /**
   * Remove documents by their IDs.
   */
  delete(ids: string[]): Promise<void>;
}

/**
 * A basic fallback vector store that performs simple string matching
 * instead of actual cosine similarity, to satisfy V1 "Free First" constraints.
 */
export class LocalMockVectorStore implements IVectorStore {
  private documents: Map<string, VectorDocument> = new Map();

  async upsert(documents: VectorDocument[]): Promise<void> {
    for (const doc of documents) {
      this.documents.set(doc.id, doc);
    }
  }

  async search(query: string, topK: number = 5): Promise<SearchResult[]> {
    // Simple mock implementation: Jaccard-like token overlap or basic includes
    const qTokens = new Set(query.toLowerCase().split(/\W+/).filter(Boolean));
    const results: SearchResult[] = [];

    for (const doc of this.documents.values()) {
      const dTokens = new Set(doc.text.toLowerCase().split(/\W+/).filter(Boolean));
      let intersection = 0;
      for (const token of qTokens) {
        if (dTokens.has(token)) {
          intersection++;
        }
      }
      
      const union = qTokens.size + dTokens.size - intersection;
      const score = union === 0 ? 0 : intersection / union;

      if (score > 0 || qTokens.size === 0) {
        results.push({ ...doc, score });
      }
    }

    return results.sort((a, b) => b.score - a.score).slice(0, topK);
  }

  async delete(ids: string[]): Promise<void> {
    for (const id of ids) {
      this.documents.delete(id);
    }
  }
}
