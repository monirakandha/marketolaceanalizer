import { describe, it, expect } from 'vitest';
import { auditTitle, auditDescription, auditStructuredData } from '../auditor';
import { UnifiedListing } from '@marketrank/types';

describe('Auditor', () => {
  describe('auditTitle', () => {
    it('penalizes completely missing titles', () => {
      const result = auditTitle({} as any);
      expect(result.breakdown.score).toBe(0);
      expect(result.weaknesses.some(w => w.type === 'CRITICAL')).toBe(true);
      expect(result.breakdown.missingData).toContain('Title');
    });

    it('penalizes short titles', () => {
      const result = auditTitle({ title: 'Short Title' } as any);
      expect(result.breakdown.failedChecks).toContain('Title too short');
      expect(result.breakdown.score).toBeLessThan(10);
    });

    it('checks for keyword stuffing', () => {
      const result = auditTitle({ title: 'Sony PS5 PS5 PS5 PS5 Console' } as any);
      expect(result.breakdown.failedChecks).toContain('Keyword stuffing detected');
    });

    it('checks for brand and model placement', () => {
      const result = auditTitle({ 
        title: 'Sony PlayStation 5 Console',
        brand: 'Sony',
        identifiers: { model: 'CFI-1000' }
      } as any);
      expect(result.breakdown.passedChecks).toContain('Brand in title');
      expect(result.weaknesses.some(w => w.message.includes('CFI-1000'))).toBe(true);
    });

    it('checks primary keyword prominence', () => {
      const result = auditTitle({ title: 'Sony PlayStation 5 Console - Best Price' } as any, { primaryKeyword: 'PlayStation 5' });
      expect(result.breakdown.passedChecks).toContain('Primary keyword prominent');
    });
  });

  describe('auditDescription', () => {
    it('penalizes missing description', () => {
      const result = auditDescription({} as any);
      expect(result.breakdown.score).toBe(0);
      expect(result.weaknesses.some(w => w.type === 'CRITICAL')).toBe(true);
    });

    it('checks for formatting and readability', () => {
      const result = auditDescription({ description: 'This is a description. '.repeat(50) } as any);
      expect(result.breakdown.failedChecks).toContain('Poor readability (wall of text)');
    });

    it('detects trust signals', () => {
      const result = auditDescription({ description: 'Buy this product. We offer a full warranty and support.' } as any);
      expect(result.breakdown.passedChecks).toContain('Trust signals found');
    });

    it('penalizes description that duplicates title', () => {
      const result = auditDescription({ title: 'Sony PlayStation 5', description: 'Sony PlayStation 5' } as any);
      expect(result.breakdown.failedChecks).toContain('Description duplicates title');
    });
  });

  describe('auditStructuredData', () => {
    it('penalizes missing critical data', () => {
      const result = auditStructuredData({} as any);
      expect(result.breakdown.failedChecks).toContain('Missing Category');
      expect(result.breakdown.failedChecks).toContain('Missing Attributes');
      expect(result.breakdown.failedChecks).toContain('Missing Images');
    });

    it('passes completely filled data', () => {
      const listing: Partial<UnifiedListing> = {
        category: 'Electronics',
        brand: 'Sony',
        attributes: { Color: 'White' },
        identifiers: { upc: '1234567890' },
        condition: 'New',
        images: ['img1.png']
      };
      const result = auditStructuredData(listing);
      expect(result.breakdown.failedChecks.length).toBe(0);
    });
  });
});
