export interface ISyncService {
  /**
   * Pushes local data up to the cloud.
   */
  syncToCloud(): Promise<void>;

  /**
   * Fetches latest data from the cloud.
   */
  fetchFromCloud(): Promise<void>;

  /**
   * Share the workspace with team members.
   */
  shareWorkspace(emails: string[]): Promise<void>;
}

export class LocalSyncService implements ISyncService {
  /**
   * In V1, this service is a stub to satisfy the architecture constraints (Rule 77),
   * ensuring that data stays entirely local (Rule 51).
   */
  async syncToCloud(): Promise<void> {
    console.log('[LocalSyncService] Cloud sync is disabled in free/local mode.');
  }

  async fetchFromCloud(): Promise<void> {
    console.log('[LocalSyncService] Cloud sync is disabled in free/local mode.');
  }

  async shareWorkspace(_emails: string[]): Promise<void> {
    throw new Error('Workspace sharing requires a connected Cloud Account (Premium Feature).');
  }
}
