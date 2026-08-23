import { UnifiedListing } from '@marketrank/types';

/**
 * Product Master (Rule 31)
 * Contains factual, immutable information about the seller's physical product.
 * AI cannot silently change these facts.
 */
export interface ProductMasterRecord {
  id: string; // Unique internal ID for the Product Master
  name: string;
  brand: string | null;
  model: string | null;
  sku: string;
  
  // Identifiers
  gtin: string | null;
  upc: string | null;
  ean: string | null;
  mpn: string | null;
  
  // Classification
  category: string | null;
  
  // Content
  features: string[];
  benefits: string[];
  
  // Physical Characteristics
  dimensions: { length: number; width: number; height: number; unit: string } | null;
  weight: { value: number; unit: string } | null;
  materials: string[];
  colors: string[];
  sizes: string[];
  
  // Technical & Details
  compatibility: string[];
  specifications: Record<string, string>;
  packageContents: string[];
  countryOfOrigin: string | null;
  certifications: string[];
  warranty: string | null;
  
  // Media
  images: string[];
  videos: string[];
  
  // Financials & Economics
  productCost: number | null;
  shippingCost: number | null;
  packagingCost: number | null;
  targetMargin: number | null;
  currency: string;
  
  // Internal
  sellerNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * CanonicalProduct (Rule 32)
 * Links multiple marketplace listings to a single Product Master.
 */
export interface CanonicalProduct {
  id: string;
  productMasterId: string;
  listings: Array<{
    marketplace: string;
    listingId: string; // SKU or canonical listing ID
    url: string;
    confidenceScore: number; // 0 to 1
    matchMethod: 'MANUAL' | 'SKU' | 'IDENTIFIER' | 'AI_HEURISTIC';
  }>;
}
