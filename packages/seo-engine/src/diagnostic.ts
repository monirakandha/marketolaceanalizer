import { UnifiedListing, DiagnosticCategory, PerformanceData } from '@marketrank/types';

export interface DiagnosticResult {
  category: DiagnosticCategory;
  issue: string;
  evidence: string;
  recommendedAction: string;
  confidence: number;
}

export function analyzeStoreGrowth(
  listing: UnifiedListing,
  performance?: PerformanceData,
  seoScore?: number
): DiagnosticResult[] {
  const diagnostics: DiagnosticResult[] = [];

  // Destructure performance with fallbacks
  const {
    impressions = null,
    pageViews = null,
    sales = null,
    conversionRate = null,
  } = performance || {};

  const hasPerformanceData = impressions !== null || pageViews !== null || sales !== null;

  if (!hasPerformanceData) {
    // If no data is available, do a basic check
    diagnostics.push({
      category: 'INSUFFICIENT DATA',
      issue: 'Missing seller performance metrics',
      evidence: 'No traffic or sales data provided for this listing.',
      recommendedAction: 'Connect your seller account to view actionable growth diagnostics.',
      confidence: 100
    });
    
    // We can still diagnose obvious structural issues
    if (!listing.attributes || Object.keys(listing.attributes).length === 0) {
      diagnostics.push({
        category: 'MISSING ATTRIBUTES',
        issue: 'Product lacks critical attributes',
        evidence: 'The attributes/item specifics field is empty.',
        recommendedAction: 'Fill out all marketplace-recommended attributes to appear in faceted search.',
        confidence: 90
      });
    }

    if (!listing.price) {
      diagnostics.push({
        category: 'PRICE PROBLEM',
        issue: 'Missing or invalid price',
        evidence: 'The product does not have a valid price set.',
        recommendedAction: 'Set a competitive price to ensure the listing can be purchased.',
        confidence: 100
      });
    }

    return diagnostics;
  }

  // We have performance data. Let's analyze.
  const isLowTraffic = (impressions !== null && impressions < 100) || (pageViews !== null && pageViews < 20);
  const isHighTraffic = (pageViews !== null && pageViews > 1000) || (impressions !== null && impressions > 5000);
  const isLowSales = sales !== null && sales < 1;
  const isLowConversion = conversionRate !== null && conversionRate < 0.01; // < 1%

  if (isHighTraffic && (isLowSales || isLowConversion)) {
    // High traffic + low sales: Investigate conversion/pricing/content.
    diagnostics.push({
      category: 'LOW CONVERSION READINESS',
      issue: 'High traffic but low sales indicate a conversion barrier.',
      evidence: `Traffic is strong (${pageViews || impressions} views/impressions), but sales are low (${sales || 0}).`,
      recommendedAction: 'Review your pricing, product images, and description quality. Ensure your product meets buyer expectations.',
      confidence: 85
    });

    if (!listing.images || listing.images.length < 3) {
      diagnostics.push({
        category: 'CONTENT QUALITY ISSUE',
        issue: 'Insufficient product images.',
        evidence: `Listing only has ${listing.images?.length || 0} images.`,
        recommendedAction: 'Add at least 4-5 high-quality images showcasing the product in use.',
        confidence: 95
      });
    }

    if (listing.reviewCount === 0 || (listing.rating && listing.rating < 3.5)) {
      diagnostics.push({
        category: 'TRUST ISSUE',
        issue: 'Poor reviews or lack of social proof.',
        evidence: `Rating: ${listing.rating || 'N/A'}, Reviews: ${listing.reviewCount || 0}.`,
        recommendedAction: 'Generate more positive reviews or address product quality issues.',
        confidence: 80
      });
    }
  } else if (isLowTraffic) {
    // Low impressions: Investigate search relevance and demand.
    diagnostics.push({
      category: 'LOW VISIBILITY',
      issue: 'Product is not appearing in buyer searches.',
      evidence: `Impressions (${impressions || 0}) and page views (${pageViews || 0}) are critically low.`,
      recommendedAction: 'Optimize your title and keywords to match high-volume buyer search terms.',
      confidence: 85
    });

    if (seoScore && seoScore < 60) {
      diagnostics.push({
        category: 'WEAK SEARCH RELEVANCE',
        issue: 'Poor SEO score is severely limiting impressions.',
        evidence: `MarketRank SEO score is ${seoScore}/100.`,
        recommendedAction: 'Complete all critical SEO optimizations to improve organic ranking.',
        confidence: 95
      });
    } else if (seoScore && seoScore >= 80) {
      // Good SEO but no traffic = demand issue or competitive disadvantage
      diagnostics.push({
        category: 'PRODUCT DEMAND ISSUE',
        issue: 'Strong SEO but low traffic suggests low market demand.',
        evidence: `SEO score is ${seoScore}/100, but traffic remains low.`,
        recommendedAction: 'Verify search volume for your primary keywords. Consider running ads to test demand.',
        confidence: 70
      });
    }
  } else if (pageViews !== null && impressions !== null && impressions > 1000 && pageViews < 10) {
    // High impressions but low page views = low CTR
    diagnostics.push({
      category: 'LOW CLICK POTENTIAL',
      issue: 'Buyers see your product in search but do not click.',
      evidence: `Impressions: ${impressions}, but only ${pageViews} page views.`,
      recommendedAction: 'Improve your main image and ensure your price is competitive in search results.',
      confidence: 90
    });
  }

  return diagnostics;
}
