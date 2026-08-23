import React, { useState, useMemo } from 'react';
import { ExtractedSearchResult, UnifiedListing } from '@marketrank/types';
import { calculateSeoScore } from '@marketrank/seo-engine';

export interface SearchPageAnalyzerProps {
  results: ExtractedSearchResult[];
  targetKeywords: string[];
  onSelectCompetitors: (competitors: ExtractedSearchResult[]) => void;
  maxCompetitors?: number;
}

export const SearchPageAnalyzer: React.FC<SearchPageAnalyzerProps> = ({
  results,
  targetKeywords,
  onSelectCompetitors,
  maxCompetitors = 10,
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const handleSelect = (url: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(url)) {
      newSelected.delete(url);
    } else {
      if (newSelected.size < maxCompetitors) {
        newSelected.add(url);
      } else {
        alert(`You can only select up to ${maxCompetitors} competitors.`);
      }
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === Math.min(results.length, maxCompetitors)) {
      setSelectedIds(new Set());
    } else {
      const newSelected = new Set<string>();
      results.slice(0, maxCompetitors).forEach(r => newSelected.add(r.url));
      setSelectedIds(newSelected);
    }
  };

  const handleConfirm = () => {
    const selectedCompetitors = results.filter(r => selectedIds.has(r.url));
    onSelectCompetitors(selectedCompetitors);
  };

  // Pre-calculate derived metrics
  const enhancedResults = useMemo(() => {
    return results.map(r => {
      // 1. Keyword Coverage
      const titleLower = r.title.toLowerCase();
      let coverageMatches = 0;
      targetKeywords.forEach(kw => {
        if (titleLower.includes(kw.toLowerCase())) {
          coverageMatches++;
        }
      });
      const keywordCoverage = targetKeywords.length > 0 
        ? Math.round((coverageMatches / targetKeywords.length) * 100) 
        : 0;

      // 2. SEO Score (using dummy UnifiedListing for partial search result data)
      const mockListing = {
        title: r.title,
        price: r.price,
        currency: r.currency,
        rating: r.rating,
        reviewCount: r.reviewCount
      } as Partial<UnifiedListing>;
      
      const seoScore = calculateSeoScore(mockListing);

      return {
        ...r,
        keywordCoverage,
        seoScore,
      };
    });
  }, [results, targetKeywords]);

  return (
    <div className="flex flex-col h-full bg-white border border-gray-200 rounded-lg shadow-sm">
      <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Search Page Analysis</h2>
          <p className="text-sm text-gray-500">
            Analyzed {results.length} visible products. 
            Selected {selectedIds.size} / {maxCompetitors} competitors.
          </p>
        </div>
        <button
          onClick={handleConfirm}
          disabled={selectedIds.size === 0}
          className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          Add {selectedIds.size} Competitors
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="px-4 py-3 text-left">
                <input 
                  type="checkbox" 
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  checked={selectedIds.size > 0 && selectedIds.size === Math.min(results.length, maxCompetitors)}
                  onChange={handleSelectAll}
                />
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Pos</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Type</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Title</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Price</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Rating</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Reviews</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Seller</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Coverage</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">SEO Score</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {enhancedResults.map((result) => (
              <tr 
                key={result.url} 
                className={`hover:bg-blue-50 transition-colors ${selectedIds.has(result.url) ? 'bg-blue-50' : ''}`}
              >
                <td className="px-4 py-3">
                  <input 
                    type="checkbox" 
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    checked={selectedIds.has(result.url)}
                    onChange={() => handleSelect(result.url)}
                  />
                </td>
                <td className="px-4 py-3 text-gray-900 font-medium">{result.position}</td>
                <td className="px-4 py-3">
                  {result.isSponsored ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                      Sponsored
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                      Organic
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-900 max-w-xs truncate" title={result.title}>
                  <a href={result.url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                    {result.title}
                  </a>
                </td>
                <td className="px-4 py-3 text-gray-900">
                  {result.price !== null ? `${result.currency} ${result.price.toFixed(2)}` : 'N/A'}
                </td>
                <td className="px-4 py-3 text-gray-900">
                  {result.rating !== null ? result.rating.toFixed(1) : '-'}
                </td>
                <td className="px-4 py-3 text-gray-500">
                  {result.reviewCount !== null ? result.reviewCount.toLocaleString() : '-'}
                </td>
                <td className="px-4 py-3 text-gray-500 max-w-[100px] truncate" title={result.seller ?? ''}>
                  {result.seller || 'Unknown'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center">
                    <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ width: `${result.keywordCoverage}%` }}
                      ></div>
                    </div>
                    <span className="text-xs text-gray-500">{result.keywordCoverage}%</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-bold ${
                    result.seoScore.total >= 80 ? 'bg-green-100 text-green-800' :
                    result.seoScore.total >= 50 ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {result.seoScore.total}
                  </span>
                </td>
              </tr>
            ))}
            {results.length === 0 && (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-gray-500">
                  No search results found to analyze.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
