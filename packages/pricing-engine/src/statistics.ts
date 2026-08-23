export interface PriceStatistics {
  min: number;
  max: number;
  average: number;
  median: number;
  percentile25: number;
  percentile75: number;
  count: number;
}

export function calculatePriceStatistics(prices: number[]): PriceStatistics | null {
  if (!prices || prices.length === 0) return null;

  const validPrices = prices.filter(p => typeof p === 'number' && !isNaN(p) && p > 0);
  if (validPrices.length === 0) return null;

  validPrices.sort((a, b) => a - b);

  const count = validPrices.length;
  const min = validPrices[0];
  const max = validPrices[count - 1];
  const sum = validPrices.reduce((acc, curr) => acc + curr, 0);
  const average = sum / count;

  const getPercentile = (p: number) => {
    if (count === 1) return validPrices[0];
    const index = (count - 1) * p;
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;
    if (upper >= count) return validPrices[lower];
    return validPrices[lower] * (1 - weight) + validPrices[upper] * weight;
  };

  return {
    min,
    max,
    average,
    median: getPercentile(0.5),
    percentile25: getPercentile(0.25),
    percentile75: getPercentile(0.75),
    count
  };
}

export function analyzePricePosition(targetPrice: number, marketPrices: number[]): { position: 'LOW' | 'BELOW_AVERAGE' | 'AVERAGE' | 'ABOVE_AVERAGE' | 'PREMIUM', percentile: number } {
  const stats = calculatePriceStatistics(marketPrices);
  if (!stats) return { position: 'AVERAGE', percentile: 50 };

  const validPrices = marketPrices.filter(p => typeof p === 'number' && !isNaN(p) && p > 0).sort((a, b) => a - b);
  
  // Calculate percentile
  let lessThanCount = 0;
  for (const p of validPrices) {
    if (targetPrice > p) lessThanCount++;
    else if (targetPrice === p) lessThanCount += 0.5;
  }
  const percentile = Math.round((lessThanCount / validPrices.length) * 100);

  let position: 'LOW' | 'BELOW_AVERAGE' | 'AVERAGE' | 'ABOVE_AVERAGE' | 'PREMIUM' = 'AVERAGE';
  
  if (percentile <= 20) position = 'LOW';
  else if (percentile <= 40) position = 'BELOW_AVERAGE';
  else if (percentile <= 60) position = 'AVERAGE';
  else if (percentile <= 80) position = 'ABOVE_AVERAGE';
  else position = 'PREMIUM';

  return { position, percentile };
}
