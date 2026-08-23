import { describe, it, expect } from 'vitest';
import { calculateProfitability, ProfitCalculatorInputs } from '../calculator';

describe('calculateProfitability', () => {
  it('calculates profit correctly with standard inputs', () => {
    const inputs: ProfitCalculatorInputs = {
      sellingPrice: 100,
      productCost: 30,
      shippingCost: 10,
      packagingCost: 5,
      marketplaceFeePercent: 15,
      paymentFeePercent: 0,
      paymentFeeFixed: 0,
      advertisingCost: 0,
      taxPercent: 0,
      otherCost: 0,
      returnAllowancePercent: 0
    };

    const result = calculateProfitability(inputs);

    // COGS = 30 + 10 + 5 = 45
    // Fee = 100 * 0.15 = 15
    // Total Cost = 45 + 15 = 60
    // Net Profit = 100 - 60 = 40
    // Margin = 40 / 100 = 40%
    // ROI = 40 / 45 = 88.89%

    expect(result.grossRevenue).toBe(100);
    expect(result.totalCost).toBe(60);
    expect(result.profit).toBe(40);
    expect(result.profitMarginPercent).toBe(40);
    expect(result.roiPercent).toBe(88.89);
  });

  it('handles advanced costs and fees', () => {
    const inputs: ProfitCalculatorInputs = {
      sellingPrice: 50,
      productCost: 10,
      shippingCost: 5,
      packagingCost: 1,
      marketplaceFeePercent: 10, // 5
      paymentFeePercent: 2.9, // 1.45
      paymentFeeFixed: 0.30, // 0.30
      advertisingCost: 2, // 2
      taxPercent: 0, 
      otherCost: 0,
      returnAllowancePercent: 2 // 1
    };

    const result = calculateProfitability(inputs);
    
    // COGS = 16
    // Fees & Ads & Allowances = 5 + 1.45 + 0.30 + 2 + 1 = 9.75
    // Total Cost = 25.75
    // Profit = 24.25

    expect(result.totalCost).toBe(25.75);
    expect(result.profit).toBe(24.25);
  });

  it('identifies unprofitable scenarios', () => {
    const inputs: ProfitCalculatorInputs = {
      sellingPrice: 50,
      productCost: 40,
      shippingCost: 10,
      packagingCost: 0,
      marketplaceFeePercent: 15,
      paymentFeePercent: 0,
      paymentFeeFixed: 0,
      advertisingCost: 5,
      taxPercent: 0,
      otherCost: 0,
      returnAllowancePercent: 0
    };
    
    const result = calculateProfitability(inputs);
    
    // Total = 50 + 7.5 + 5 = 62.5
    // Net = -12.5
    
    expect(result.profit).toBe(-12.5);
    expect(result.profitMarginPercent).toBeLessThan(0);
  });
});
