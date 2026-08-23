import React from 'react';

export type DataSourceType =
  | 'LIVE PAGE'
  | 'STRUCTURED DATA'
  | 'SEARCH OBSERVATION'
  | 'PUBLIC SUGGESTION'
  | 'PUBLIC SIGNAL'
  | 'TREND SIGNAL'
  | 'CALCULATED'
  | 'ESTIMATED'
  | 'USER PROVIDED'
  | 'API'
  | 'OFFICIAL API'
  | 'SELLER API'
  | 'UNAVAILABLE'
  | 'GOOGLE ADS'
  | 'GOOGLE TRENDS'
  | 'LOCAL ANALYSIS'
  | 'AI SUGGESTION';

export interface DataSourceBadgeProps {
  source: DataSourceType;
  timestamp: string | Date;
  confidence?: number;
  className?: string;
}

export const DataSourceBadge: React.FC<DataSourceBadgeProps> = ({
  source,
  timestamp,
  confidence,
  className = '',
}) => {
  // Determine variant based on source for visual distinction
  let variantClass = 'bg-gray-100 text-gray-800 border-gray-200';
  
  if (['API', 'OFFICIAL API', 'SELLER API', 'GOOGLE ADS', 'GOOGLE TRENDS', 'TREND SIGNAL'].includes(source)) {
    variantClass = 'bg-blue-100 text-blue-800 border-blue-200';
  } else if (['LIVE PAGE', 'STRUCTURED DATA', 'SEARCH OBSERVATION', 'PUBLIC SIGNAL', 'PUBLIC SUGGESTION', 'LOCAL ANALYSIS'].includes(source)) {
    variantClass = 'bg-green-100 text-green-800 border-green-200';
  } else if (['CALCULATED', 'ESTIMATED', 'AI SUGGESTION'].includes(source)) {
    variantClass = 'bg-amber-100 text-amber-800 border-amber-200';
  } else if (source === 'UNAVAILABLE') {
    variantClass = 'bg-red-100 text-red-800 border-red-200';
  } else if (source === 'USER PROVIDED') {
    variantClass = 'bg-purple-100 text-purple-800 border-purple-200';
  }

  const formattedDate = new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <div 
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border ${variantClass} ${className}`}
      title={`Source: ${source} | Fetched: ${formattedDate}${confidence !== undefined ? ` | Confidence: ${(confidence * 100).toFixed(0)}%` : ''}`}
    >
      <span>{source}</span>
      {confidence !== undefined && (
        <span className="opacity-75 text-[10px]">
          {(confidence * 100).toFixed(0)}%
        </span>
      )}
      <span className="opacity-50 text-[10px] hidden sm:inline-block">
        {formattedDate}
      </span>
    </div>
  );
};
