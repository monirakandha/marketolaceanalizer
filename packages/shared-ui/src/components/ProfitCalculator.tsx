import React, { useState, useEffect } from 'react';
import { 
  ProfitCalculatorInputs, 
  ProfitCalculatorResults, 
  calculateProfitability,
  MARKETPLACE_FEE_PRESETS
} from '@marketrank/pricing-engine';

export const ProfitCalculatorUI: React.FC<{ 
  initialSellingPrice?: number;
  onSellingPriceChange?: (price: number) => void;
}> = ({ initialSellingPrice = 49.99, onSellingPriceChange }) => {
  const [presetName, setPresetName] = useState<string>('Amazon (Avg Category)');
  
  const [inputs, setInputs] = useState<ProfitCalculatorInputs>({
    sellingPrice: initialSellingPrice,
    productCost: 12.00,
    shippingCost: 5.00,
    marketplaceFeePercent: 15.0,
    paymentFeePercent: 0,
    paymentFeeFixed: 0,
    advertisingCost: 3.50,
    packagingCost: 1.00,
    taxPercent: 0,
    otherCost: 0,
    returnAllowancePercent: 2.0
  });

  const [results, setResults] = useState<ProfitCalculatorResults | null>(null);

  useEffect(() => {
    setResults(calculateProfitability(inputs));
  }, [inputs]);

  const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = MARKETPLACE_FEE_PRESETS.find((p: any) => p.name === e.target.value);
    setPresetName(e.target.value);
    if (selected) {
      setInputs((prev: ProfitCalculatorInputs) => ({
        ...prev,
        marketplaceFeePercent: selected.marketplaceFeePercent,
        paymentFeePercent: selected.paymentFeePercent,
        paymentFeeFixed: selected.paymentFeeFixed
      }));
    }
  };

  const handleChange = (field: keyof ProfitCalculatorInputs, value: string) => {
    const num = parseFloat(value);
    const parsed = isNaN(num) ? 0 : num;
    setInputs((prev: ProfitCalculatorInputs) => ({
      ...prev,
      [field]: parsed
    }));
    if (field === 'sellingPrice' && onSellingPriceChange) {
      onSellingPriceChange(parsed);
    }
  };

  const InputField = ({ label, field, type = 'currency' }: { label: string, field: keyof ProfitCalculatorInputs, type?: 'currency' | 'percent' }) => (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-semibold text-gray-700">{label}</label>
      <div className="relative">
        {type === 'currency' && <span className="absolute left-2.5 top-2 text-gray-500 text-sm">$</span>}
        <input 
          type="number"
          step="0.01"
          value={inputs[field] === 0 ? '' : inputs[field]}
          onChange={(e) => handleChange(field, e.target.value)}
          className={`w-full border border-gray-300 rounded-md py-1.5 ${type === 'currency' ? 'pl-6 pr-3' : 'pl-3 pr-6'} text-sm focus:ring-2 focus:ring-blue-500 outline-none`}
        />
        {type === 'percent' && <span className="absolute right-2.5 top-2 text-gray-500 text-sm">%</span>}
      </div>
    </div>
  );

  const ResultCard = ({ label, value, type = 'currency', highlight = false }: { label: string, value: number, type?: 'currency' | 'percent' | 'multiplier', highlight?: boolean }) => {
    let formatted = value.toString();
    if (type === 'currency') formatted = `$${value.toFixed(2)}`;
    if (type === 'percent') formatted = `${value.toFixed(2)}%`;
    if (type === 'multiplier') formatted = `${value.toFixed(2)}x`;

    const color = highlight ? (value > 0 ? 'text-green-600' : 'text-red-600') : 'text-gray-900';
    
    return (
      <div className={`p-4 rounded-lg flex flex-col items-center justify-center text-center ${highlight ? 'bg-blue-50 border border-blue-100' : 'bg-gray-50 border border-gray-200'}`}>
        <span className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">{label}</span>
        <span className={`text-xl font-bold ${color}`}>{formatted}</span>
      </div>
    );
  };

  if (!results) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden max-w-5xl mx-auto flex flex-col md:flex-row">
      
      {/* INPUTS PANEL */}
      <div className="md:w-1/2 p-6 bg-gray-50/50 border-r border-gray-200 flex flex-col gap-6">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Profit & Price Calculator</h2>
          <p className="text-sm text-gray-500">Calculate margins, ROI, and break-even points instantly.</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <InputField label="Selling Price" field="sellingPrice" type="currency" />
          <InputField label="Product Cost (COGS)" field="productCost" type="currency" />
          <InputField label="Shipping Cost" field="shippingCost" type="currency" />
          <InputField label="Packaging Cost" field="packagingCost" type="currency" />
        </div>

        <hr className="border-gray-200" />

        <div className="flex flex-col gap-3">
          <label className="text-sm font-semibold text-gray-900">Marketplace Fees</label>
          <div className="flex items-center gap-2">
            <select 
              value={presetName}
              onChange={handlePresetChange}
              className="text-sm border border-gray-300 rounded-md py-1.5 px-3 bg-white w-full max-w-[250px] outline-none focus:ring-2 focus:ring-blue-500"
            >
              {MARKETPLACE_FEE_PRESETS.map((p: any) => (
                <option key={p.name} value={p.name}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs p-2 rounded flex items-start gap-2">
            <span className="mt-0.5">⚠️</span>
            <p><strong>Warning:</strong> Marketplace fees change frequently. These presets are estimates. Verify current fee structures in your official seller dashboard.</p>
          </div>
          
          <div className="grid grid-cols-3 gap-4 mt-1">
            <InputField label="Marketplace Fee" field="marketplaceFeePercent" type="percent" />
            <InputField label="Payment Fee" field="paymentFeePercent" type="percent" />
            <InputField label="Fixed Fee" field="paymentFeeFixed" type="currency" />
          </div>
        </div>

        <hr className="border-gray-200" />

        <div className="grid grid-cols-2 gap-4">
          <InputField label="Advertising Cost/Unit" field="advertisingCost" type="currency" />
          <InputField label="Return Allowance" field="returnAllowancePercent" type="percent" />
          <InputField label="Tax" field="taxPercent" type="percent" />
          <InputField label="Other Costs" field="otherCost" type="currency" />
        </div>

      </div>

      {/* RESULTS PANEL */}
      <div className="md:w-1/2 p-6 flex flex-col gap-6">
        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Analysis Results</h3>
        
        <div className="grid grid-cols-2 gap-4">
          <ResultCard label="Net Profit" value={results.profit} type="currency" highlight />
          <ResultCard label="Profit Margin" value={results.profitMarginPercent} type="percent" highlight />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <ResultCard label="Gross Revenue" value={results.grossRevenue} type="currency" />
          <ResultCard label="Total Costs" value={results.totalCost} type="currency" />
          <ResultCard label="ROI" value={results.roiPercent} type="percent" />
          <ResultCard label="Markup" value={results.markupPercent} type="percent" />
          <ResultCard label="Break-Even Price" value={results.breakEvenPrice} type="currency" />
        </div>

        <div className="mt-4 bg-gray-900 rounded-lg p-5 text-white">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Advertising Limits</h4>
          <div className="flex justify-between items-end border-b border-gray-700 pb-3 mb-3">
            <div className="flex flex-col">
              <span className="text-sm text-gray-300">Maximum Ad Spend</span>
              <span className="text-xs text-gray-500">Max spend per unit to break even</span>
            </div>
            <span className="text-xl font-bold text-blue-400">${results.maximumAdSpend.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-end">
            <div className="flex flex-col">
              <span className="text-sm text-gray-300">Break-Even ROAS</span>
              <span className="text-xs text-gray-500">Minimum ROAS target</span>
            </div>
            <span className="text-xl font-bold text-blue-400">{results.breakEvenROAS.toFixed(2)}x</span>
          </div>
        </div>

      </div>
    </div>
  );
};
