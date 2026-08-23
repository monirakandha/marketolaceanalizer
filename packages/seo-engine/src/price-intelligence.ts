import { UnifiedListing } from '@marketrank/types';

export type PriceClassification = 'Premium' | 'Above Market' | 'Market Average' | 'Below Market' | 'Aggressive';

export interface PriceIntelligenceReport {
  currentPrice: number;
  averageCompetitorPrice: number;
  medianCompetitorPrice: number;
  minPrice: number;
  maxPrice: number;
  priceRange: number;
  pricePosition: number; // 1 = highest, N = lowest (rank among competitors + self)
  differenceFromAverage: number;
  differencePercentage: number;
  shippingAdjustedPrice: number;
  discountPercentage: number;
  classification: PriceClassification;
}

export function analyzePriceIntelligence(
  targetListing: UnifiedListing,
  competitorListings: UnifiedListing[]
): PriceIntelligenceReport {
  const currentPrice = targetListing.price || 0;
  const shippingCost = targetListing.shippingPrice || 0;
  const shippingAdjustedPrice = currentPrice + shippingCost;
  
  const discountPercentage = targetListing.originalPrice && targetListing.originalPrice > currentPrice
    ? ((targetListing.originalPrice - currentPrice) / targetListing.originalPrice) * 100
    : 0;

  if (!competitorListings || competitorListings.length === 0) {
    return {
      currentPrice,
      averageCompetitorPrice: 0,
      medianCompetitorPrice: 0,
      minPrice: currentPrice,
      maxPrice: currentPrice,
      priceRange: 0,
      pricePosition: 1,
      differenceFromAverage: 0,
      differencePercentage: 0,
      shippingAdjustedPrice,
      discountPercentage,
      classification: 'Market Average'
    };
  }

  // Filter out invalid prices
  const validCompetitors = competitorListings.filter(c => typeof c.price === 'number' && c.price > 0);
  
  if (validCompetitors.length === 0) {
    // Fallback if competitors exist but have no prices
    return {
      currentPrice,
      averageCompetitorPrice: 0,
      medianCompetitorPrice: 0,
      minPrice: currentPrice,
      maxPrice: currentPrice,
      priceRange: 0,
      pricePosition: 1,
      differenceFromAverage: 0,
      differencePercentage: 0,
      shippingAdjustedPrice,
      discountPercentage,
      classification: 'Market Average'
    };
  }

  const compPrices = validCompetitors.map(c => c.price!);
  compPrices.sort((a, b) => a - b);

  const minPrice = compPrices[0];
  const maxPrice = compPrices[compPrices.length - 1];
  const priceRange = maxPrice - minPrice;

  const totalCompPrice = compPrices.reduce((sum, p) => sum + p, 0);
  const averageCompetitorPrice = totalCompPrice / compPrices.length;

  let medianCompetitorPrice = 0;
  const mid = Math.floor(compPrices.length / 2);
  if (compPrices.length % 2 === 0) {
    medianCompetitorPrice = (compPrices[mid - 1] + compPrices[mid]) / 2;
  } else {
    medianCompetitorPrice = compPrices[mid];
  }

  const differenceFromAverage = currentPrice - averageCompetitorPrice;
  const differencePercentage = (differenceFromAverage / averageCompetitorPrice) * 100;

  // Calculate Price Position (Rank among competitors + target)
  const allPrices = [...compPrices, currentPrice].sort((a, b) => b - a);
  const pricePosition = allPrices.indexOf(currentPrice) + 1;

  // Classification
  let classification: PriceClassification = 'Market Average';
  
  if (currentPrice > averageCompetitorPrice * 1.25) {
    classification = 'Premium';
  } else if (currentPrice > averageCompetitorPrice * 1.05) {
    classification = 'Above Market';
  } else if (currentPrice < averageCompetitorPrice * 0.75) {
    classification = 'Aggressive';
  } else if (currentPrice < averageCompetitorPrice * 0.95) {
    classification = 'Below Market';
  }

  return {
    currentPrice,
    averageCompetitorPrice,
    medianCompetitorPrice,
    minPrice,
    maxPrice,
    priceRange,
    pricePosition,
    differenceFromAverage,
    differencePercentage,
    shippingAdjustedPrice,
    discountPercentage,
    classification
  };
}
