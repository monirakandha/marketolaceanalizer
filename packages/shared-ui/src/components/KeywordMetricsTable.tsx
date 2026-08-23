import React, { useState, useMemo } from 'react';
import { Keyword } from '@marketrank/types';
import { DataSourceBadge } from './DataSourceBadge';

export interface KeywordMetricsTableProps {
  keywords: Keyword[];
  className?: string;
}

type SortField = keyof Keyword | 'googleSignal';
type SortDirection = 'asc' | 'desc';

export const KeywordMetricsTable: React.FC<KeywordMetricsTableProps> = ({ keywords, className = '' }) => {
  const [sortField, setSortField] = useState<SortField>('relevanceScore');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc'); // Default new sort to descending for scores
    }
  };

  const sortedKeywords = useMemo(() => {
    return [...keywords].sort((a, b) => {
      let valA: any = a[sortField as keyof Keyword];
      let valB: any = b[sortField as keyof Keyword];

      // Derived fields for sorting
      if (sortField === 'googleSignal') {
        valA = a.googleSearchVolume || 0;
        valB = b.googleSearchVolume || 0;
      }

      // Handle nulls
      if (valA == null) valA = -Infinity;
      if (valB == null) valB = -Infinity;

      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [keywords, sortField, sortDir]);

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
            <SortHeader field="keyword" label="Keyword" />
            <SortHeader field="types" label="Type / Intent" />
            <SortHeader field="sources" label="Source" />
            <SortHeader field="wordCount" label="Words" />
            <SortHeader field="relevanceScore" label="Relevance" />
            <SortHeader field="opportunityScore" label="Opportunity" />
            <SortHeader field="competitionScore" label="Competition" />
            <SortHeader field="trendScore" label="Trend Score" />
            <SortHeader field="marketplaceSignal" label="Mkt Signal" />
            <SortHeader field="observedRanks" label="Observed Rank" />
            <SortHeader field="titlePresence" label="Title Used" />
            <SortHeader field="descriptionPresence" label="Desc Used" />
            <SortHeader field="competitorFrequency" label="Comp. Usage" />
            <SortHeader field="googleSearchVolume" label="Search Volume" />
            <SortHeader field="averageCpc" label="CPC" />
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Data Confidence
            </th>
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Last Updated
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {sortedKeywords.map((kw, idx) => {
            // Rule 16 Logic for Google Trends and Search Volume
            let displayVolume = 'Not Available';
            if (kw.googleSearchVolume != null) {
              displayVolume = kw.googleSearchVolume.toLocaleString();
            } else if (kw.types.includes('Trend')) {
              displayVolume = 'Trend Index'; // Display relative popularity
            }

            // Rule 16 Logic for CPC
            const displayCpc = kw.averageCpc != null ? `$${kw.averageCpc.toFixed(2)}` : 'Unavailable';

            // Observed Rank
            const bestRank = kw.observedRanks && kw.observedRanks.length > 0 
              ? Math.min(...kw.observedRanks.map((r: any) => r.position)) 
              : null;

            return (
              <tr key={kw.id || `kw-${idx}`} className="hover:bg-gray-50">
                <td className="px-3 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                  {kw.keyword}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  <div className="flex flex-wrap gap-1 w-32">
                    {kw.types.slice(0, 3).map((t: string) => (
                      <span key={t} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-100 text-blue-800">
                        {t}
                      </span>
                    ))}
                    {kw.types.length > 3 && (
                      <span className="text-xs text-gray-400">+{kw.types.length - 3}</span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  <div className="flex flex-col gap-1 w-24">
                    {kw.sources.slice(0, 2).map((s: string) => (
                      <span key={s} className="truncate text-xs">{s}</span>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500 text-center">
                  {kw.wordCount}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm">
                  {kw.relevanceScore != null ? (
                    <span className={`font-semibold ${kw.relevanceScore > 75 ? 'text-green-600' : kw.relevanceScore > 50 ? 'text-amber-600' : 'text-gray-500'}`}>
                      {kw.relevanceScore}
                    </span>
                  ) : '-'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500 text-center">
                  {kw.opportunityScore != null ? kw.opportunityScore : '-'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500 text-center">
                  {kw.competitionScore != null ? kw.competitionScore : '-'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500 text-center">
                  {kw.trendScore != null ? kw.trendScore : '-'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500 text-center">
                  {kw.marketplaceSignal != null ? kw.marketplaceSignal : '-'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm">
                  {bestRank != null ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                      #{bestRank}
                    </span>
                  ) : '-'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-center">
                  {kw.titlePresence ? <span className="text-green-600">✓</span> : <span className="text-gray-300">-</span>}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-center">
                  {kw.descriptionPresence ? <span className="text-green-600">✓</span> : <span className="text-gray-300">-</span>}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500 text-center">
                  {kw.competitorFrequency || '-'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {displayVolume}
                  {kw.googleSearchVolume == null && displayVolume === 'Not Available' && (
                    <span className="block text-[10px] text-amber-600">(Estimated/Unknown)</span>
                  )}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {displayCpc}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {kw.dataConfidence != null ? (
                    <DataSourceBadge 
                      source={kw.dataConfidence > 0.8 ? 'OFFICIAL API' : 'CALCULATED'} 
                      timestamp={kw.updatedAt || new Date()} 
                      confidence={kw.dataConfidence} 
                    />
                  ) : (
                    <DataSourceBadge 
                      source="UNAVAILABLE" 
                      timestamp={kw.updatedAt || new Date()} 
                    />
                  )}
                </td>
                <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-500">
                  {kw.updatedAt ? new Date(kw.updatedAt).toLocaleDateString() : '-'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
