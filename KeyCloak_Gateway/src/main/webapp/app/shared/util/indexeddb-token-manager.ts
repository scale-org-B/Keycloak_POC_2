/**
 * IndexedDB Token Manager for Cross-Origin Token Sharing
 * Allows sharing authentication tokens between different ports/origins
 */

export interface TokenData {
  id: string;
  idToken: string;
  accessToken?: string;
  refreshToken?: string;
  tokenType: string;
  expiresAt: number;
  issuedAt: number;
  userInfo: {
    sub: string;
    preferred_username: string;
    email?: string;
    name?: string;
    roles?: string[];
    groups?: string[];
  };
  targetUI?: string;
  sourceOrigin: string;
}

export interface UISelectionData {
  id: string;
  targetUI: string;
  targetURL: string;
  selectedAt: number;
  sourceOrigin: string;
}

class IndexedDBTokenManager {
  private dbName = 'CrossOriginAuthDB';
  private version = 1;
  private tokenStoreName = 'auth_tokens';
  private uiSelectionStoreName = 'ui_selections';
  private db: IDBDatabase | null = null;

  constructor() {
    this.initDB();
  }

  /**
   * Initialize IndexedDB
   */
  private async initDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => {
        console.error('❌ IndexedDB failed to open:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.warn('✅ IndexedDB opened successfully');
        resolve();
      };

      request.onupgradeneeded = event => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create tokens store
        if (!db.objectStoreNames.contains(this.tokenStoreName)) {
          const tokenStore = db.createObjectStore(this.tokenStoreName, { keyPath: 'id' });
          tokenStore.createIndex('expiresAt', 'expiresAt', { unique: false });
          tokenStore.createIndex('sourceOrigin', 'sourceOrigin', { unique: false });
          console.warn('📦 Created auth_tokens store');
        }

        // Create UI selections store
        if (!db.objectStoreNames.contains(this.uiSelectionStoreName)) {
          const uiStore = db.createObjectStore(this.uiSelectionStoreName, { keyPath: 'id' });
          uiStore.createIndex('selectedAt', 'selectedAt', { unique: false });
          uiStore.createIndex('targetUI', 'targetUI', { unique: false });
          console.warn('📦 Created ui_selections store');
        }
      };
    });
  }

  /**
   * Ensure database is ready
   */
  private async ensureDB(): Promise<IDBDatabase> {
    if (!this.db) {
      await this.initDB();
    }
    if (!this.db) {
      throw new Error('Failed to initialize IndexedDB');
    }
    return this.db;
  }

  /**
   * Store authentication token data
   */
  async storeToken(tokenData: Omit<TokenData, 'id' | 'issuedAt' | 'sourceOrigin'>): Promise<boolean> {
    try {
      const db = await this.ensureDB();

      const fullTokenData: TokenData = {
        id: 'current_auth_token',
        issuedAt: Date.now(),
        sourceOrigin: window.location.origin,
        ...tokenData,
      };

      const transaction = db.transaction([this.tokenStoreName], 'readwrite');
      const store = transaction.objectStore(this.tokenStoreName);

      await new Promise<void>((resolve, reject) => {
        const request = store.put(fullTokenData);
        request.onsuccess = () => {
          console.warn('✅ Token stored in IndexedDB:', {
            user: fullTokenData.userInfo.preferred_username,
            expiresAt: new Date(fullTokenData.expiresAt).toISOString(),
            targetUI: fullTokenData.targetUI,
          });
          resolve();
        };
        request.onerror = () => reject(request.error);
      });

      return true;
    } catch (error) {
      console.error('❌ Failed to store token in IndexedDB:', error);
      return false;
    }
  }

  /**
   * Retrieve authentication token data
   */
  async getToken(): Promise<TokenData | null> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction([this.tokenStoreName], 'readonly');
      const store = transaction.objectStore(this.tokenStoreName);

      return new Promise<TokenData | null>((resolve, reject) => {
        const request = store.get('current_auth_token');

        request.onsuccess = () => {
          const tokenData = request.result as TokenData;

          if (!tokenData) {
            console.warn('ℹ️ No token found in IndexedDB');
            resolve(null);
            return;
          }

          // Check if token is expired
          if (Date.now() >= tokenData.expiresAt) {
            console.warn('⏰ Token found but expired, removing...');
            this.clearToken();
            resolve(null);
            return;
          }

          console.warn('✅ Valid token retrieved from IndexedDB:', {
            user: tokenData.userInfo.preferred_username,
            expiresIn: Math.round((tokenData.expiresAt - Date.now()) / 1000) + 's',
            sourceOrigin: tokenData.sourceOrigin,
          });

          resolve(tokenData);
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('❌ Failed to retrieve token from IndexedDB:', error);
      return null;
    }
  }

  /**
   * Store UI selection data
   */
  async storeUISelection(targetUI: string, targetURL: string): Promise<boolean> {
    try {
      const db = await this.ensureDB();

      const selectionData: UISelectionData = {
        id: 'current_ui_selection',
        targetUI,
        targetURL,
        selectedAt: Date.now(),
        sourceOrigin: window.location.origin,
      };

      const transaction = db.transaction([this.uiSelectionStoreName], 'readwrite');
      const store = transaction.objectStore(this.uiSelectionStoreName);

      await new Promise<void>((resolve, reject) => {
        const request = store.put(selectionData);
        request.onsuccess = () => {
          console.warn('✅ UI selection stored in IndexedDB:', selectionData);
          resolve();
        };
        request.onerror = () => reject(request.error);
      });

      return true;
    } catch (error) {
      console.error('❌ Failed to store UI selection in IndexedDB:', error);
      return false;
    }
  }

  /**
   * Retrieve UI selection data
   */
  async getUISelection(): Promise<UISelectionData | null> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction([this.uiSelectionStoreName], 'readonly');
      const store = transaction.objectStore(this.uiSelectionStoreName);

      return new Promise<UISelectionData | null>((resolve, reject) => {
        const request = store.get('current_ui_selection');

        request.onsuccess = () => {
          const selectionData = request.result as UISelectionData;

          if (selectionData) {
            console.warn('✅ UI selection retrieved from IndexedDB:', selectionData);
          } else {
            console.warn('ℹ️ No UI selection found in IndexedDB');
          }

          resolve(selectionData);
        };

        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('❌ Failed to retrieve UI selection from IndexedDB:', error);
      return null;
    }
  }

  /**
   * Clear authentication token
   */
  async clearToken(): Promise<boolean> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction([this.tokenStoreName], 'readwrite');
      const store = transaction.objectStore(this.tokenStoreName);

      await new Promise<void>((resolve, reject) => {
        const request = store.delete('current_auth_token');
        request.onsuccess = () => {
          console.warn('✅ Token cleared from IndexedDB');
          resolve();
        };
        request.onerror = () => reject(request.error);
      });

      return true;
    } catch (error) {
      console.error('❌ Failed to clear token from IndexedDB:', error);
      return false;
    }
  }

  /**
   * Clear UI selection
   */
  async clearUISelection(): Promise<boolean> {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction([this.uiSelectionStoreName], 'readwrite');
      const store = transaction.objectStore(this.uiSelectionStoreName);

      await new Promise<void>((resolve, reject) => {
        const request = store.delete('current_ui_selection');
        request.onsuccess = () => {
          console.warn('✅ UI selection cleared from IndexedDB');
          resolve();
        };
        request.onerror = () => reject(request.error);
      });

      return true;
    } catch (error) {
      console.error('❌ Failed to clear UI selection from IndexedDB:', error);
      return false;
    }
  }

  /**
   * Clear all data
   */
  async clearAll(): Promise<boolean> {
    try {
      const tokenCleared = await this.clearToken();
      const selectionCleared = await this.clearUISelection();

      console.warn('🧹 All IndexedDB data cleared');
      return tokenCleared && selectionCleared;
    } catch (error) {
      console.error('❌ Failed to clear all IndexedDB data:', error);
      return false;
    }
  }

  /**
   * Check if token exists and is valid
   */
  async hasValidToken(): Promise<boolean> {
    const tokenData = await this.getToken();
    return tokenData !== null;
  }

  /**
   * Get token expiration info
   */
  async getTokenExpirationInfo(): Promise<{ expiresAt: number; expiresIn: number; isExpired: boolean } | null> {
    const tokenData = await this.getToken();

    if (!tokenData) {
      return null;
    }

    const now = Date.now();
    const expiresIn = Math.max(0, tokenData.expiresAt - now);
    const isExpired = now >= tokenData.expiresAt;

    return {
      expiresAt: tokenData.expiresAt,
      expiresIn,
      isExpired,
    };
  }
}

// Export singleton instance
export const indexedDBTokenManager = new IndexedDBTokenManager();
export default indexedDBTokenManager;
