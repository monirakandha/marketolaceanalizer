export interface SalesEstimate {
  listingId: string;
  estimatedMonthlySales: number;
  confidence: number;
  source: string;
  calculatedAt: Date;
}

export interface RevenueEstimate {
  listingId: string;
  estimatedMonthlyRevenue: number;
  currency: string;
  confidence: number;
  source: string;
  calculatedAt: Date;
}

export interface HistoricalRank {
  listingId: string;
  keyword: string;
  rank: number;
  observedAt: Date;
  source: string;
}

export interface ListingExperiment {
  id: string;
  listingId: string;
  name: string;
  status: 'DRAFT' | 'RUNNING' | 'COMPLETED' | 'CANCELLED';
  startDate: Date;
  endDate?: Date;
  hypothesis: string;
  variants: ABTestVariant[];
}

export interface ABTestVariant {
  id: string;
  name: string;
  changes: {
    field: string;
    oldValue: string;
    newValue: string;
  }[];
  metrics?: {
    sessions?: number;
    conversions?: number;
    sales?: number;
  };
}
