import { 
  UnifiedListing, 
  CompetitorConfig, 
  DiscoveredCompetitor, 
  CompetitorConfigSchema 
} from '@marketrank/types';

export class CompetitorDiscoveryService {
  private config: CompetitorConfig;
  private discovered: Map<string, DiscoveredCompetitor> = new Map();

  constructor(config?: Partial<CompetitorConfig>) {
    this.config = CompetitorConfigSchema.parse(config || {});
  }

  /**
   * Safely adds a competitor if the source is permitted and limits aren't exceeded.
   */
  public addCompetitor(
    listing: UnifiedListing, 
    source: DiscoveredCompetitor['source'], 
    isSponsored: boolean = false
  ): boolean {
    if (!this.config.allowedSources.includes(source)) {
      return false; // Source not permitted by config
    }

    const id = listing.id || listing.url || 'unknown';

    if (this.discovered.has(id)) {
      return false; // Already tracking this competitor
    }

    // Force sponsored listings to be strictly labeled (Rule 59)
    const isStrictlySponsored = isSponsored || source === 'Sponsored Listing';
    const finalSource = isStrictlySponsored ? 'Sponsored Listing' : source;

    const competitor: DiscoveredCompetitor = {
      listing,
      source: finalSource,
      isSponsored: isStrictlySponsored,
      discoveredAt: new Date().toISOString()
    };

    this.discovered.set(id, competitor);
    return true;
  }

  /**
   * Retrieves the current list of discovered competitors.
   * If there are more than the configured max, it truncates the list.
   * It prioritizes non-sponsored listings if truncation is necessary, to avoid skewed results.
   */
  public getCompetitors(): DiscoveredCompetitor[] {
    const all = Array.from(this.discovered.values());
    
    // If under max, return all
    if (all.length <= this.config.maxCompetitors) {
      return all;
    }

    // Prioritize organic over sponsored if we have too many
    all.sort((a, b) => {
      if (a.isSponsored === b.isSponsored) return 0;
      return a.isSponsored ? 1 : -1;
    });

    return all.slice(0, this.config.maxCompetitors);
  }

  /**
   * Allows manual UI override for user-selected competitors.
   * "Allow user to select competitors."
   */
  public manuallyRemoveCompetitor(id: string): boolean {
    return this.discovered.delete(id);
  }

  public updateConfig(newConfig: Partial<CompetitorConfig>) {
    this.config = CompetitorConfigSchema.parse({ ...this.config, ...newConfig });
  }

  public getConfig(): CompetitorConfig {
    return this.config;
  }

  public clear() {
    this.discovered.clear();
  }
}
