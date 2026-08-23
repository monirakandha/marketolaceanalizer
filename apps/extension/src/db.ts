import Dexie, { type Table } from 'dexie';
import { UnifiedListing } from '@marketrank/types';

export interface CachedListing extends UnifiedListing {
  id?: string;
  savedAt: number;
}

export interface CachedKeyword {
  keyword: string;
  searchVolume?: number | null;
  competitionLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | null;
  savedAt: number;
}

export class MarketRankDexie extends Dexie {
  listings!: Table<CachedListing, string>;
  keywords!: Table<CachedKeyword, string>;

  constructor() {
    super('MarketRankDB');
    this.version(1).stores({
      listings: '++id, marketplace, title, url, savedAt',
      keywords: 'keyword, savedAt'
    });
  }

  async saveListing(listing: UnifiedListing): Promise<string> {
    const cachedListing: CachedListing = {
      ...listing,
      savedAt: Date.now()
    };
    // If it has a url, use it or let ++id handle it
    const id = await this.listings.put(cachedListing);
    return id;
  }

  async getListings(): Promise<CachedListing[]> {
    return this.listings.toArray();
  }

  async saveKeyword(kw: string, volume?: number | null, competition?: 'LOW' | 'MEDIUM' | 'HIGH' | null): Promise<void> {
    await this.keywords.put({
      keyword: kw,
      searchVolume: volume,
      competitionLevel: competition,
      savedAt: Date.now()
    });
  }

  async getKeywords(): Promise<CachedKeyword[]> {
    return this.keywords.toArray();
  }
}

export const db = new MarketRankDexie();
