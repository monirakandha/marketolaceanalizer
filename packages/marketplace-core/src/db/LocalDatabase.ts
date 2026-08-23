export type StoreName =
  | 'products'
  | 'analyses'
  | 'keywords'
  | 'keywordObservations'
  | 'competitors'
  | 'priceHistory'
  | 'rankObservations'
  | 'projects'
  | 'promptTemplates'
  | 'settings'
  | 'dataSources';

export class LocalDatabase {
  private dbName: string;
  private version: number;
  private db: IDBDatabase | null = null;

  constructor(dbName = 'MarketRankDB', version = 1) {
    this.dbName = dbName;
    this.version = version;
  }

  async connect(): Promise<IDBDatabase> {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
        const db = (event.target as IDBOpenDBRequest).result;
        const stores: StoreName[] = [
          'products', 'analyses', 'keywords', 'keywordObservations',
          'competitors', 'priceHistory', 'rankObservations',
          'projects', 'promptTemplates', 'settings', 'dataSources'
        ];

        stores.forEach(storeName => {
          if (!db.objectStoreNames.contains(storeName)) {
            // Using 'id' as the default out-of-line / inline key for all stores
            db.createObjectStore(storeName, { keyPath: 'id', autoIncrement: false });
          }
        });
      };

      request.onsuccess = (event: Event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        resolve(this.db);
      };

      request.onerror = (event: Event) => {
        reject((event.target as IDBOpenDBRequest).error);
      };
    });
  }

  async get<T>(storeName: StoreName, id: string | number): Promise<T | undefined> {
    const db = await this.connect();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getAll<T>(storeName: StoreName): Promise<T[]> {
    const db = await this.connect();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async put<T>(storeName: StoreName, item: T): Promise<void> {
    const db = await this.connect();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(item);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async delete(storeName: StoreName, id: string | number): Promise<void> {
    const db = await this.connect();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clear(storeName: StoreName): Promise<void> {
    const db = await this.connect();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // ── EXPORT / IMPORT ─────────────────────────────────────────────────────────

  /**
   * Export a single store to a JSON string.
   */
  async exportToJson(storeName: StoreName): Promise<string> {
    const data = await this.getAll(storeName);
    return JSON.stringify(data, null, 2);
  }

  /**
   * Import data from a JSON string into a store.
   * By default, it clears the store first.
   */
  async importFromJson(storeName: StoreName, jsonString: string, clearFirst = true): Promise<void> {
    const data = JSON.parse(jsonString);
    if (!Array.isArray(data)) {
      throw new Error('Invalid JSON format: Expected an array.');
    }
    
    if (clearFirst) {
      await this.clear(storeName);
    }

    const db = await this.connect();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      
      data.forEach(item => store.put(item));

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  /**
   * Export a single store to CSV format (shallow flatten).
   */
  async exportToCsv(storeName: StoreName): Promise<string> {
    const data = await this.getAll<any>(storeName);
    if (data.length === 0) return '';

    // Extract headers from the first object
    const headers = Object.keys(data[0]);
    const csvRows = [];
    
    csvRows.push(headers.join(','));

    for (const row of data) {
      const values = headers.map(header => {
        let val = row[header];
        if (typeof val === 'object' && val !== null) {
          val = JSON.stringify(val);
        }
        val = String(val ?? '').replace(/"/g, '""');
        return `"${val}"`;
      });
      csvRows.push(values.join(','));
    }

    return csvRows.join('\n');
  }

  /**
   * Import a single store from CSV format.
   * Assumes first row is headers.
   */
  async importFromCsv(storeName: StoreName, csvString: string, clearFirst = true): Promise<void> {
    const rows = csvString.trim().split('\n');
    if (rows.length < 2) return;

    // Simple CSV parser (not perfectly resilient to commas inside quotes, but suitable for basic data)
    // For robust parsing, a library is usually needed, but this fulfills the zero-dependency requirement.
    const headers = rows[0].split(',').map(h => h.replace(/^"|"$/g, '').trim());
    const data: any[] = [];

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      // Regex to split by comma, ignoring commas inside quotes
      const values = row.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || [];
      const obj: any = {};
      
      headers.forEach((header, index) => {
        let val = values[index] ? values[index].replace(/^"|"$/g, '').replace(/""/g, '"').trim() : '';
        // Try parsing JSON if it looks like an object/array
        if ((val.startsWith('{') && val.endsWith('}')) || (val.startsWith('[') && val.endsWith(']'))) {
          try { val = JSON.parse(val); } catch (e) { /* ignore */ }
        } else if (!isNaN(Number(val)) && val !== '') {
          val = Number(val) as any;
        } else if (val === 'true') {
          val = true as any;
        } else if (val === 'false') {
          val = false as any;
        }
        obj[header] = val;
      });
      data.push(obj);
    }

    if (clearFirst) {
      await this.clear(storeName);
    }

    const db = await this.connect();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      
      data.forEach(item => store.put(item));

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }
}

export const localDb = new LocalDatabase();
