// Web Worker to offload heavy keyword extraction and frequency analysis from the main thread.
self.addEventListener('message', (event) => {
  const { action, payload } = event.data;

  if (action === 'ANALYZE_TEXT_KEYWORDS') {
    const { text, stopWords = [] } = payload;
    if (!text || typeof text !== 'string') {
      self.postMessage({ success: false, error: 'Invalid text payload' });
      return;
    }

    try {
      const stopWordsSet = new Set(stopWords.map((w: string) => w.toLowerCase()));
      
      // Clean and split text
      const cleanText = text
        .toLowerCase()
        .replace(/[^\w\s-]/g, ' ') // keep letters, numbers, spaces, and hyphens
        .replace(/\s+/g, ' ');

      const words = cleanText.split(' ').filter(word => {
        return word.length > 2 && !stopWordsSet.has(word) && !/^\d+$/.test(word);
      });

      // Frequency map for unigrams
      const unigramFreq: Record<string, number> = {};
      for (const word of words) {
        unigramFreq[word] = (unigramFreq[word] || 0) + 1;
      }

      // Frequency map for bigrams
      const bigramFreq: Record<string, number> = {};
      for (let i = 0; i < words.length - 1; i++) {
        const bigram = `${words[i]} ${words[i + 1]}`;
        bigramFreq[bigram] = (bigramFreq[bigram] || 0) + 1;
      }

      const topUnigrams = Object.entries(unigramFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 30)
        .map(([word, count]) => ({ keyword: word, count }));

      const topBigrams = Object.entries(bigramFreq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([phrase, count]) => ({ keyword: phrase, count }));

      self.postMessage({
        success: true,
        action,
        data: {
          unigrams: topUnigrams,
          bigrams: topBigrams
        }
      });
    } catch (e: any) {
      self.postMessage({ success: false, error: e.message });
    }
  }
});
