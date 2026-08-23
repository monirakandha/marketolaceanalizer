export interface ProfitCalculatorInputs {
  sellingPrice: number;
  productCost: number;
  shippingCost: number;
  marketplaceFeePercent: number; // e.g., 15 for 15%
  paymentFeePercent: number; // e.g., 2.9 for 2.9%
  paymentFeeFixed: number; // e.g., 0.30 for $0.30
  advertisingCost: number; // Fixed amount or per unit
  packagingCost: number;
  taxPercent: number;
  otherCost: number;
  returnAllowancePercent: number; // Expected return rate impact
}

export interface ProfitCalculatorResults {
  grossRevenue: number;
  totalCost: number;
  profit: number;
  profitMarginPercent: number;
  markupPercent: number;
  breakEvenPrice: number;
  breakEvenROAS: number;
  maximumAdSpend: number;
  roiPercent: number;
}

export interface MarketplaceFeePreset {
  name: string;
  marketplaceFeePercent: number;
  paymentFeePercent: number;
  paymentFeeFixed: number;
}

// WARNING: Marketplace fees change frequently. These presets are estimates.
// Sellers must verify current fee structures in official seller central/dashboards.
export const MARKETPLACE_FEE_PRESETS: MarketplaceFeePreset[] = [
  { name: 'Amazon (Avg Category)', marketplaceFeePercent: 15, paymentFeePercent: 0, paymentFeeFixed: 0 },
  { name: 'eBay (Avg Category)', marketplaceFeePercent: 12.9, paymentFeePercent: 0, paymentFeeFixed: 0.30 },
  { name: 'Etsy (Standard)', marketplaceFeePercent: 6.5, paymentFeePercent: 3, paymentFeeFixed: 0.25 },
  { name: 'Walmart (Avg Category)', marketplaceFeePercent: 15, paymentFeePercent: 0, paymentFeeFixed: 0 },
  { name: 'Custom', marketplaceFeePercent: 0, paymentFeePercent: 0, paymentFeeFixed: 0 }
];

export function calculateProfitability(inputs: ProfitCalculatorInputs): ProfitCalculatorResults {
  const {
    sellingPrice,
    productCost,
    shippingCost,
    marketplaceFeePercent,
    paymentFeePercent,
    paymentFeeFixed,
    advertisingCost,
    packagingCost,
    taxPercent,
    otherCost,
    returnAllowancePercent
  } = inputs;

  const grossRevenue = sellingPrice;
  
  const marketplaceFeeAmount = sellingPrice * (marketplaceFeePercent / 100);
  const paymentFeeAmount = (sellingPrice * (paymentFeePercent / 100)) + paymentFeeFixed;
  const taxAmount = sellingPrice * (taxPercent / 100);
  
  const returnAllowanceAmount = sellingPrice * (returnAllowancePercent / 100);

  const totalCost = 
    productCost + 
    shippingCost + 
    marketplaceFeeAmount + 
    paymentFeeAmount + 
    advertisingCost + 
    packagingCost + 
    taxAmount + 
    otherCost + 
    returnAllowanceAmount;

  const profit = grossRevenue - totalCost;
  const profitMarginPercent = grossRevenue > 0 ? (profit / grossRevenue) * 100 : 0;
  
  const cogs = productCost + shippingCost + packagingCost + otherCost;
  const markupPercent = cogs > 0 ? (profit / cogs) * 100 : 0;
  const roiPercent = cogs > 0 ? (profit / cogs) * 100 : 0;

  const variablePercent = (marketplaceFeePercent + paymentFeePercent + taxPercent + returnAllowancePercent) / 100;
  const fixedCosts = cogs + paymentFeeFixed + advertisingCost;
  const breakEvenPrice = variablePercent < 1 ? fixedCosts / (1 - variablePercent) : 0;

  const profitBeforeAds = profit + advertisingCost;
  const maximumAdSpend = Math.max(0, profitBeforeAds);

  const breakEvenROAS = maximumAdSpend > 0 ? sellingPrice / maximumAdSpend : 0;

  return {
    grossRevenue: Number(grossRevenue.toFixed(2)),
    totalCost: Number(totalCost.toFixed(2)),
    profit: Number(profit.toFixed(2)),
    profitMarginPercent: Number(profitMarginPercent.toFixed(2)),
    markupPercent: Number(markupPercent.toFixed(2)),
    breakEvenPrice: Number(breakEvenPrice.toFixed(2)),
    breakEvenROAS: Number(breakEvenROAS.toFixed(2)),
    maximumAdSpend: Number(maximumAdSpend.toFixed(2)),
    roiPercent: Number(roiPercent.toFixed(2))
  };
}
