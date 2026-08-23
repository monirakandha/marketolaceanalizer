import { describe, it, expect } from 'vitest';
import { calculatePriceStatistics, analyzePricePosition } from '../statistics';

describe('calculatePriceStatistics', () => {
  it('returns null for empty array', () => {
    expect(calculatePriceStatistics([])).toBeNull();
  });

  it('filters out invalid values', () => {
    const stats = calculatePriceStatistics([10, -5, NaN, 20, 0, 30] as any);
    expect(stats?.count).toBe(3);
    expect(stats?.min).toBe(10);
    expect(stats?.max).toBe(30);
  });

  it('calculates correct statistics for sorted array', () => {
    const stats = calculatePriceStatistics([10, 20, 30, 40, 50]);
    expect(stats?.min).toBe(10);
    expect(stats?.max).toBe(50);
    expect(stats?.average).toBe(30);
    expect(stats?.median).toBe(30);
    expect(stats?.count).toBe(5);
  });

  it('calculates percentiles correctly', () => {
    const stats = calculatePriceStatistics([10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
    expect(stats?.percentile25).toBe(32.5);
    expect(stats?.median).toBe(55);
    expect(stats?.percentile75).toBe(77.5);
  });

  it('handles single value array', () => {
    const stats = calculatePriceStatistics([42]);
    expect(stats?.min).toBe(42);
    expect(stats?.max).toBe(42);
    expect(stats?.average).toBe(42);
    expect(stats?.median).toBe(42);
    expect(stats?.percentile25).toBe(42);
    expect(stats?.percentile75).toBe(42);
  });
});

describe('analyzePricePosition', () => {
  const marketPrices = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  it('returns LOW for bottom 20%', () => {
    const { position, percentile } = analyzePricePosition(15, marketPrices);
    expect(position).toBe('LOW');
    expect(percentile).toBe(10); // 1 is strictly less than 15 (which is 10), but wait, 10 is less than 15. So 1/10 = 10%.
  });

  it('returns BELOW_AVERAGE for 20-40%', () => {
    const { position } = analyzePricePosition(35, marketPrices);
    expect(position).toBe('BELOW_AVERAGE');
  });

  it('returns AVERAGE for 40-60%', () => {
    const { position } = analyzePricePosition(55, marketPrices);
    expect(position).toBe('AVERAGE');
  });

  it('returns ABOVE_AVERAGE for 60-80%', () => {
    const { position } = analyzePricePosition(75, marketPrices);
    expect(position).toBe('ABOVE_AVERAGE');
  });

  it('returns PREMIUM for >80%', () => {
    const { position } = analyzePricePosition(95, marketPrices);
    expect(position).toBe('PREMIUM');
  });

  it('handles exact matches in market prices', () => {
    const { percentile } = analyzePricePosition(50, marketPrices);
    // less than 50: 10,20,30,40 (4 elements) + 0.5 for exact match = 4.5 / 10 = 45%
    expect(percentile).toBe(45);
  });

  it('returns AVERAGE if market is empty', () => {
    const { position, percentile } = analyzePricePosition(50, []);
    expect(position).toBe('AVERAGE');
    expect(percentile).toBe(50);
  });
});
