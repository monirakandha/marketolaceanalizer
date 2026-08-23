import React, { useState, useMemo } from 'react';
import { CompetitorComparisonMetrics } from '@marketrank/seo-engine';

export interface CompetitorComparisonTableProps {
  comparisons: CompetitorComparisonMetrics[];
  className?: string;
  onRemoveCompetitor?: (id: string) => void;
}

type SortField = keyof CompetitorComparisonMetrics | 'price' | 'rating' | 'reviews' | 'sold';
type SortDirection = 'asc' | 'desc';

export const CompetitorComparisonTable: React.FC<CompetitorComparisonTableProps> = ({ 
  comparisons, 
  className = '',
  onRemoveCompetitor
}) => {
  const [sortField, setSortField] = useState<SortField>('seoScore');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const sortedComparisons = useMemo(() => {
    return [...comparisons].sort((a, b) => {
      let valA: any = a[sortField as keyof CompetitorComparisonMetrics];
      let valB: any = b[sortField as keyof CompetitorComparisonMetrics];

      if (sortField === 'price') {
        valA = a.competitor.price || 0;
        valB = b.competitor.price || 0;
      } else if (sortField === 'rating') {
        valA = a.competitor.rating || 0;
        valB = b.competitor.rating || 0;
      } else if (sortField === 'reviews') {
        valA = a.competitor.reviewCount || 0;
        valB = b.competitor.reviewCount || 0;
      } else if (sortField === 'sold') {
        valA = a.competitor.soldCount || 0;
        valB = b.competitor.soldCount || 0;
      }

      if (valA == null) valA = -Infinity;
      if (valB == null) valB = -Infinity;

      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [comparisons, sortField, sortDir]);

  const SortHeader = ({ field, label }: { field: SortField, label: string }) => (
    <th 
      className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none whitespace-nowrap"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        {sortField === field && (
          <span className="text-gray-900">{sortDir === 'asc' ? '↑' : '↓'}</span>
        )}
      </div>
    </th>
  );

  return (
    <div className={`overflow-x-auto shadow ring-1 ring-black ring-opacity-5 md:rounded-lg bg-white ${className}`}>
      <table className="min-w-full divide-y divide-gray-300">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Seller</th>
            <SortHeader field="price" label="Price" />
            <SortHeader field="priceDifference" label="Price Diff" />
            <SortHeader field="seoScore" label="SEO Score" />
            <SortHeader field="rating" label="Rating" />
            <SortHeader field="reviews" label="Reviews" />
            <SortHeader field="sold" label="Sold" />
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Images</th>
            <SortHeader field="titleLength" label="Title Len" />
            <SortHeader field="keywordCount" label="Keywords" />
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">Primary Keywords</th>
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">Missing (Opportunity)</th>
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">Shared Terms</th>
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">Attributes</th>
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {sortedComparisons.map((comp, idx) => {
            const item = comp.competitor;
            const diffPrefix = comp.priceDifference > 0 ? '+' : '';
            const diffColor = comp.priceDifference > 0 ? 'text-red-600' : comp.priceDifference < 0 ? 'text-green-600' : 'text-gray-500';

            return (
              <tr key={item.id || `comp-${idx}`} className={`hover:bg-gray-50 ${comp.isSponsored ? 'bg-amber-50/30' : ''}`}>
                <td className="px-3 py-2 text-sm text-gray-900 max-w-xs">
                  <div className="flex flex-col">
                    <a href={item.url} target="_blank" rel="noreferrer" className="font-medium text-blue-600 hover:underline line-clamp-2" title={item.title}>
                      {item.title}
                    </a>
                    {comp.isSponsored && <span className="inline-block mt-1 text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded w-fit">SPONSORED</span>}
                  </div>
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {item.sellerName || 'Unknown'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  {item.price ? `$${item.price.toFixed(2)}` : 'N/A'}
                  {item.shippingPrice ? <span className="block text-[10px] text-gray-500">+$${item.shippingPrice.toFixed(2)} shp</span> : null}
                </td>
                <td className={`px-3 py-2 whitespace-nowrap text-sm font-bold ${diffColor}`}>
                  {comp.priceDifference !== 0 ? `${diffPrefix}$${comp.priceDifference.toFixed(2)}` : 'Same'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm font-semibold text-gray-700">
                  {comp.seoScore}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {item.rating ? `${item.rating} ★` : '-'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {item.reviewCount ? item.reviewCount.toLocaleString() : '-'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {item.soldCount ? item.soldCount.toLocaleString() : '-'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {item.images?.length || 0}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {comp.titleLength}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {comp.keywordCount}
                </td>
                <td className="px-3 py-2 text-sm text-gray-500">
                  <div className="flex flex-wrap gap-1">
                    {comp.primaryKeywords.map((k: string) => (
                      <span key={k} className="inline-block bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded text-xs border border-blue-100">{k}</span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2 text-sm text-gray-500">
                  <div className="flex flex-wrap gap-1">
                    {comp.missingKeywords.map((k: string) => (
                      <span key={k} className="inline-block bg-green-50 text-green-700 px-1.5 py-0.5 rounded text-xs border border-green-100">{k}</span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2 text-sm text-gray-500">
                  <div className="flex flex-wrap gap-1">
                    {comp.sharedKeywords.map((k: string) => (
                      <span key={k} className="inline-block bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded text-xs border border-gray-200">{k}</span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2 text-sm text-gray-500">
                  <div className="flex flex-col gap-0.5 text-xs">
                    {Object.entries(item.attributes || {}).slice(0, 4).map(([k, v]) => (
                      <div key={k} className="truncate" title={`${k}: ${v}`}>
                        <span className="font-semibold text-gray-700">{k}:</span> {String(v)}
                      </div>
                    ))}
                    {Object.keys(item.attributes || {}).length > 4 && (
                      <span className="text-gray-400 italic">+{Object.keys(item.attributes || {}).length - 4} more</span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {onRemoveCompetitor && item.id && (
                    <button 
                      onClick={() => onRemoveCompetitor(item.id!)}
                      className="text-red-500 hover:text-red-700 text-xs font-medium"
                    >
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
