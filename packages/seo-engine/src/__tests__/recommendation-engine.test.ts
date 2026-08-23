import { describe, it, expect } from 'vitest';
import { generateRule22Recommendations } from '../recommendation-engine';
import { ListingWeakness } from '../index';

describe('Recommendation Engine', () => {
  it('maps CRITICAL weaknesses correctly', () => {
    const weaknesses: ListingWeakness[] = [
      { type: 'CRITICAL', category: 'PRICING', message: 'Price is missing.' }
    ];
    
    const recs = generateRule22Recommendations(weaknesses);
    expect(recs.length).toBe(1);
    expect(recs[0].priority).toBe('CRITICAL');
    expect(recs[0].reason).toContain('Price is the primary driver');
  });

  it('maps WARNING weaknesses based on category', () => {
    const weaknesses: ListingWeakness[] = [
      { type: 'WARNING', category: 'TITLE', message: 'Title is too short.' },
      { type: 'WARNING', category: 'DESCRIPTION', message: 'Description is too short.' }
    ];
    
    const recs = generateRule22Recommendations(weaknesses);
    expect(recs.length).toBe(2);
    // Title should map to HIGH
    const titleRec = recs.find(r => r.issue === 'Title is too short.');
    expect(titleRec?.priority).toBe('HIGH');
    
    // Description should map to MEDIUM
    const descRec = recs.find(r => r.issue === 'Description is too short.');
    expect(descRec?.priority).toBe('MEDIUM');
  });

  it('sorts recommendations by priority (CRITICAL -> HIGH -> MEDIUM -> LOW)', () => {
    const weaknesses: ListingWeakness[] = [
      { type: 'INFO', category: 'MEDIA', message: 'Improve image quality.' }, // MEDIUM
      { type: 'WARNING', category: 'TITLE', message: 'Title is too short.' }, // HIGH
      { type: 'CRITICAL', category: 'PRICING', message: 'Price is missing.' } // CRITICAL
    ];
    
    const recs = generateRule22Recommendations(weaknesses);
    expect(recs.length).toBe(3);
    expect(recs[0].priority).toBe('CRITICAL');
    expect(recs[1].priority).toBe('HIGH');
    expect(recs[2].priority).toBe('MEDIUM');
  });
});
