export type KeywordCategory = 'PRIMARY' | 'SECONDARY' | 'LONG_TAIL' | 'BUYER_INTENT' | 'SEMANTIC';
export type PlacementRecommendation = 'YES' | 'NO' | 'OPTIONAL' | string;

export interface KeywordPlacement {
  keyword: string;
  category: KeywordCategory;
  title: PlacementRecommendation;
  description: PlacementRecommendation;
  attributes: PlacementRecommendation;
  faq: PlacementRecommendation;
}

export function generateKeywordPlacementMap(
  keywords: Array<{ word: string, category: KeywordCategory }>
): KeywordPlacement[] {
  let primaryCount = 0;

  return keywords.map(k => {
    let title: PlacementRecommendation = 'NO';
    let description: PlacementRecommendation = 'YES';
    let attributes: PlacementRecommendation = 'OPTIONAL';
    let faq: PlacementRecommendation = 'NO';

    switch (k.category) {
      case 'PRIMARY':
        // Only put the first 2-3 primary keywords in the title to avoid stuffing
        if (primaryCount < 2) {
          title = 'YES';
          primaryCount++;
        } else {
          title = 'OPTIONAL';
        }
        attributes = 'YES';
        break;
      
      case 'SECONDARY':
        title = 'OPTIONAL';
        attributes = 'YES';
        break;

      case 'LONG_TAIL':
        title = 'NO';
        attributes = 'OPTIONAL';
        faq = 'YES'; // Long tail questions are great for FAQ/AEO
        break;

      case 'BUYER_INTENT':
        title = 'OPTIONAL'; // e.g. "for laptop" might be too long for title
        attributes = 'YES';
        faq = 'YES';
        break;

      case 'SEMANTIC':
        title = 'NO';
        attributes = 'YES'; // Great for backend search terms
        break;
    }

    return {
      keyword: k.word,
      category: k.category,
      title,
      description,
      attributes,
      faq
    };
  });
}
