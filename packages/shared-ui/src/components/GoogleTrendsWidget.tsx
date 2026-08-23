import React from 'react';

export interface GoogleTrendsWidgetProps {
  keyword: string;
  geo?: string; // e.g., 'US', 'GB'. Leave empty for worldwide
  timeframe?: string; // e.g., 'today 12-m', 'now 7-d', 'today 5-y'
  type?: 'TIMESERIES' | 'GEO_MAP' | 'RELATED_QUERIES';
}

export const GoogleTrendsWidget: React.FC<GoogleTrendsWidgetProps> = ({
  keyword,
  geo = '',
  timeframe = 'today 12-m',
  type = 'TIMESERIES'
}) => {
  if (!keyword) {
    return <div className="text-gray-500 p-4">No keyword provided for Google Trends.</div>;
  }

  // Construct the JSON request object expected by the Google Trends embed
  const reqObj = {
    comparisonItem: [
      {
        keyword: keyword,
        geo: geo,
        time: timeframe
      }
    ],
    category: 0,
    property: ""
  };

  const reqJson = JSON.stringify(reqObj);
  const encodedReq = encodeURIComponent(reqJson);
  const encodedQuery = encodeURIComponent(`q=${keyword}&date=${timeframe}${geo ? `&geo=${geo}` : ''}`);

  // Base embed URL
  const embedUrl = `https://trends.google.com/trends/embed/explore/${type}?req=${encodedReq}&tz=420&eq=${encodedQuery}`;

  return (
    <div className="flex flex-col bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
      <div className="bg-yellow-50 p-3 border-b border-yellow-200">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">
              IMPORTANT: Google Trends Data
            </h3>
            <div className="mt-1 text-sm text-yellow-700">
              <p>
                The Google Trends index represents <strong>relative interest (0-100)</strong>, NOT exact monthly search volume. A value of 100 is the peak popularity for the term.
              </p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="w-full relative" style={{ minHeight: '400px' }}>
        <iframe
          title={`Google Trends ${type} for ${keyword}`}
          src={embedUrl}
          width="100%"
          height="400"
          frameBorder="0"
          scrolling="no"
          sandbox="allow-same-origin allow-scripts allow-popups"
          className="absolute inset-0 w-full h-full"
        />
      </div>
    </div>
  );
};
