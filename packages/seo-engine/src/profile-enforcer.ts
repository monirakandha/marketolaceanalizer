import { UnifiedListing } from '@marketrank/types';
import { SeoProfile } from '@marketrank/marketplace-core';

export interface ProfileViolation {
  level: 'ERROR' | 'WARNING';
  category: 'TITLE' | 'DESCRIPTION' | 'MEDIA' | 'TAGS' | 'IDENTIFIERS';
  message: string;
  currentValue?: any;
  expectedValue?: any;
}

export interface ProfileEnforcementResult {
  isValid: boolean;
  violations: ProfileViolation[];
  complianceScore: number; // 0 to 100 based on warnings/errors
}

/**
 * SeoProfileEnforcer — Rule 64
 * Enforces marketplace-specific SEO rules and limits against a UnifiedListing.
 */
export class SeoProfileEnforcer {
  static enforce(listing: Partial<UnifiedListing>, profile: SeoProfile): ProfileEnforcementResult {
    const violations: ProfileViolation[] = [];
    
    // Title Checks
    const title = listing.title || '';
    if (!title) {
       violations.push({ level: 'ERROR', category: 'TITLE', message: 'Title is required' });
    } else {
       if (title.length < profile.titleRules.minLength) {
          violations.push({ level: 'ERROR', category: 'TITLE', message: `Title must be at least ${profile.titleRules.minLength} characters`, currentValue: title.length, expectedValue: profile.titleRules.minLength });
       }
       if (title.length > profile.titleRules.maxLength) {
          violations.push({ level: 'ERROR', category: 'TITLE', message: `Title must be at most ${profile.titleRules.maxLength} characters`, currentValue: title.length, expectedValue: profile.titleRules.maxLength });
       }
    }

    // Description Checks
    if (listing.description) {
       if (listing.description.length > profile.descriptionRules.maxLength) {
          violations.push({ level: 'ERROR', category: 'DESCRIPTION', message: `Description exceeds max length of ${profile.descriptionRules.maxLength}`, currentValue: listing.description.length, expectedValue: profile.descriptionRules.maxLength });
       }
       if (!profile.descriptionRules.allowsHtml && /<[a-z][\s\S]*>/i.test(listing.description)) {
          violations.push({ level: 'ERROR', category: 'DESCRIPTION', message: 'HTML is not allowed in description on this marketplace' });
       }
    }

    // Images
    const imageCount = listing.images ? listing.images.length : 0;
    if (imageCount < profile.imageRecommendations.minCount) {
       violations.push({ level: 'WARNING', category: 'MEDIA', message: `Minimum ${profile.imageRecommendations.minCount} images recommended`, currentValue: imageCount, expectedValue: profile.imageRecommendations.minCount });
    }
    if (imageCount > profile.imageRecommendations.maxCount) {
       violations.push({ level: 'WARNING', category: 'MEDIA', message: `Maximum ${profile.imageRecommendations.maxCount} images allowed`, currentValue: imageCount, expectedValue: profile.imageRecommendations.maxCount });
    }

    // Identifiers
    const identifiers = listing.identifiers || {};
    if (profile.identifierRequirements.requiresUpc && !identifiers.upc && !identifiers.ean && !identifiers.gtin) {
       violations.push({ level: 'ERROR', category: 'IDENTIFIERS', message: 'UPC, EAN, or GTIN is required' });
    }
    if (profile.identifierRequirements.requiresBrand && !listing.brand) {
       violations.push({ level: 'ERROR', category: 'IDENTIFIERS', message: 'Brand is required' });
    }
    if (profile.identifierRequirements.requiresMpn && !identifiers.mpn) {
       violations.push({ level: 'ERROR', category: 'IDENTIFIERS', message: 'MPN is required' });
    }

    // Tags
    if (profile.tagRules.supported && listing.tags) {
       if (listing.tags.length > profile.tagRules.maxTags) {
          violations.push({ level: 'WARNING', category: 'TAGS', message: `Maximum ${profile.tagRules.maxTags} tags allowed`, currentValue: listing.tags.length, expectedValue: profile.tagRules.maxTags });
       }
       const longTags = listing.tags.filter(t => t.length > profile.tagRules.maxLengthPerTag);
       if (longTags.length > 0) {
          violations.push({ level: 'ERROR', category: 'TAGS', message: `Tags must not exceed ${profile.tagRules.maxLengthPerTag} characters` });
       }
    } else if (!profile.tagRules.supported && listing.tags && listing.tags.length > 0) {
       violations.push({ level: 'WARNING', category: 'TAGS', message: 'Tags are not supported on this marketplace and will be ignored' });
    }

    // Calculate score
    const errors = violations.filter(v => v.level === 'ERROR').length;
    const warnings = violations.filter(v => v.level === 'WARNING').length;
    let complianceScore = 100 - (errors * 15) - (warnings * 5);
    if (complianceScore < 0) complianceScore = 0;

    return {
      isValid: errors === 0,
      violations,
      complianceScore
    };
  }
}
