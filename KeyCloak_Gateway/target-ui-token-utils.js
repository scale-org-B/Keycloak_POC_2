/**
 * Token Utilities for Target UI (Port 2700)
 * This file should be included in your target UI application
 * to retrieve and manage tokens from IndexedDB
 */

class TargetUITokenManager {
  constructor() {
    this.dbName = 'CrossOriginAuthDB';
    this.version = 1;
    this.tokenStoreName = 'auth_tokens';
    this.uiSelectionStoreName = 'ui_selections';
    this.db = null;

    this.initDB();
  }

  /**
   * Initialize IndexedDB connection
   */
  async initDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => {
        console.error('❌ IndexedDB failed to open:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('✅ IndexedDB opened successfully on target UI');
        resolve();
      };

      request.onupgradeneeded = event => {
        const db = event.target.result;

        // Create stores if they don't exist
        if (!db.objectStoreNames.contains(this.tokenStoreName)) {
          const tokenStore = db.createObjectStore(this.tokenStoreName, { keyPath: 'id' });
          tokenStore.createIndex('expiresAt', 'expiresAt', { unique: false });
          tokenStore.createIndex('sourceOrigin', 'sourceOrigin', { unique: false });
        }

        if (!db.objectStoreNames.contains(this.uiSelectionStoreName)) {
          const uiStore = db.createObjectStore(this.uiSelectionStoreName, { keyPath: 'id' });
          uiStore.createIndex('selectedAt', 'selectedAt', { unique: false });
          uiStore.createIndex('targetUI', 'targetUI', { unique: false });
        }
      };
    });
  }

  /**
   * Ensure database is ready
   */
  async ensureDB() {
    if (!this.db) {
      await this.initDB();
    }
    if (!this.db) {
      throw new Error('Failed to initialize IndexedDB');
    }
    return this.db;
  }

  /**
   * Get authentication token from IndexedDB
   */
  async getAuthToken() {
    try {
      const db = await this.ensureDB();

      // Check if the object store exists
      if (!db.objectStoreNames.contains(this.tokenStoreName)) {
        console.warn(`⚠️ Object store '${this.tokenStoreName}' not found. Database may need to be recreated.`);
        return null;
      }

      const transaction = db.transaction([this.tokenStoreName], 'readonly');
      const store = transaction.objectStore(this.tokenStoreName);

      return new Promise((resolve, reject) => {
        const request = store.get('current_auth_token');

        request.onsuccess = () => {
          const tokenData = request.result;

          if (!tokenData) {
            console.log('ℹ️ No authentication token found in IndexedDB');
            resolve(null);
            return;
          }

          // Check if token is expired
          if (Date.now() >= tokenData.expiresAt) {
            console.log('⏰ Token found but expired, clearing...');
            this.clearAuthToken();
            resolve(null);
            return;
          }

          console.log('✅ Valid authentication token retrieved:', {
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
   * Store token locally for API calls
   */
  storeTokenLocally(tokenData) {
    try {
      localStorage.setItem('auth_token', tokenData.idToken);
      localStorage.setItem('token_type', tokenData.tokenType);
      localStorage.setItem('token_expires_at', tokenData.expiresAt.toString());
      localStorage.setItem('user_info', JSON.stringify(tokenData.userInfo));

      console.log('✅ Token stored locally for API calls');
      return true;
    } catch (error) {
      console.error('❌ Failed to store token locally:', error);
      return false;
    }
  }

  /**
   * Get stored token for API calls
   */
  getLocalToken() {
    try {
      const token = localStorage.getItem('auth_token');
      const tokenType = localStorage.getItem('token_type') || 'Bearer';
      const expiresAt = localStorage.getItem('token_expires_at');
      const userInfo = localStorage.getItem('user_info');

      if (!token || !expiresAt) {
        return null;
      }

      // Check expiration
      if (Date.now() >= parseInt(expiresAt)) {
        console.log('⏰ Local token expired, clearing...');
        this.clearLocalToken();
        return null;
      }

      return {
        token,
        tokenType,
        expiresAt: parseInt(expiresAt),
        userInfo: userInfo ? JSON.parse(userInfo) : null,
      };
    } catch (error) {
      console.error('❌ Failed to get local token:', error);
      return null;
    }
  }

  /**
   * Clear local token storage
   */
  clearLocalToken() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('token_type');
    localStorage.removeItem('token_expires_at');
    localStorage.removeItem('user_info');
    console.log('🧹 Local token storage cleared');
  }

  /**
   * Clear authentication token from IndexedDB
   */
  async clearAuthToken() {
    try {
      const db = await this.ensureDB();
      const transaction = db.transaction([this.tokenStoreName], 'readwrite');
      const store = transaction.objectStore(this.tokenStoreName);

      return new Promise((resolve, reject) => {
        const request = store.delete('current_auth_token');
        request.onsuccess = () => {
          console.log('✅ Authentication token cleared from IndexedDB');
          resolve(true);
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('❌ Failed to clear token from IndexedDB:', error);
      return false;
    }
  }

  /**
   * Clear and recreate IndexedDB
   */
  async clearAndRecreateDB() {
    console.log('🧹 Clearing and recreating IndexedDB...');

    try {
      // Close current connection
      if (this.db) {
        this.db.close();
        this.db = null;
      }

      // Delete the database
      const deleteRequest = indexedDB.deleteDatabase(this.dbName);

      return new Promise((resolve, reject) => {
        deleteRequest.onsuccess = async () => {
          console.log('✅ IndexedDB deleted successfully');
          // Reinitialize
          await this.initDB();
          resolve(true);
        };

        deleteRequest.onerror = () => {
          console.error('❌ Failed to delete IndexedDB:', deleteRequest.error);
          reject(deleteRequest.error);
        };
      });
    } catch (error) {
      console.error('❌ Error clearing IndexedDB:', error);
      return false;
    }
  }

  /**
   * Setup authentication for the target UI
   */
  async setupAuthentication() {
    console.log('🔐 Setting up authentication for target UI...');

    // First check if we have a valid local token
    const localToken = this.getLocalToken();
    if (localToken) {
      console.log('✅ Valid local token found, authentication ready');
      return {
        authenticated: true,
        token: localToken.token,
        userInfo: localToken.userInfo,
      };
    }

    // If no local token, check IndexedDB
    let tokenData = await this.getAuthToken();

    // If IndexedDB access failed, try to recreate it
    if (tokenData === null) {
      console.log('🔄 IndexedDB access failed, attempting to recreate...');
      await this.clearAndRecreateDB();
      tokenData = await this.getAuthToken();
    }

    if (tokenData) {
      // Store token locally for API calls
      const stored = this.storeTokenLocally(tokenData);
      if (stored) {
        console.log('✅ Authentication setup complete from IndexedDB');
        return {
          authenticated: true,
          token: tokenData.idToken,
          userInfo: tokenData.userInfo,
        };
      }
    }

    console.log('❌ No valid authentication found');
    return {
      authenticated: false,
      token: null,
      userInfo: null,
    };
  }

  /**
   * Get authorization header for API calls
   */
  getAuthorizationHeader() {
    const localToken = this.getLocalToken();
    if (localToken) {
      return `${localToken.tokenType} ${localToken.token}`;
    }
    return null;
  }

  /**
   * Setup axios interceptor for automatic token inclusion
   */
  setupAxiosInterceptor() {
    if (typeof axios !== 'undefined') {
      axios.interceptors.request.use(
        config => {
          const authHeader = this.getAuthorizationHeader();
          if (authHeader) {
            config.headers.Authorization = authHeader;
            console.log('🔗 Added authorization header to request');
          }
          return config;
        },
        error => {
          return Promise.reject(error);
        },
      );

      axios.interceptors.response.use(
        response => response,
        error => {
          if (error.response && error.response.status === 401) {
            console.log('🔒 Received 401, clearing tokens and redirecting to login');
            this.clearLocalToken();
            this.clearAuthToken();
            window.location.href = 'http://localhost:9000';
          }
          return Promise.reject(error);
        },
      );

      console.log('✅ Axios interceptors configured');
    }
  }

  /**
   * Logout and redirect to main UI
   */
  async logout() {
    console.log('🚪 Logging out...');
    this.clearLocalToken();
    await this.clearAuthToken();
    window.location.href = 'http://localhost:9000';
  }
}

// Create and export singleton instance
const targetUITokenManager = new TargetUITokenManager();

// Auto-setup when script loads
document.addEventListener('DOMContentLoaded', async () => {
  console.log('🌍 Target UI Token Manager loaded');

  // Setup authentication
  const authResult = await targetUITokenManager.setupAuthentication();

  if (authResult.authenticated) {
    console.log('✅ User authenticated:', authResult.userInfo.preferred_username);

    // Setup axios interceptor if axios is available
    targetUITokenManager.setupAxiosInterceptor();

    // Dispatch custom event for UI to handle
    window.dispatchEvent(
      new CustomEvent('authenticationReady', {
        detail: authResult,
      }),
    );
  } else {
    console.log('❌ User not authenticated, may need to redirect to login');

    // Dispatch custom event for UI to handle
    window.dispatchEvent(
      new CustomEvent('authenticationFailed', {
        detail: { reason: 'No valid token found' },
      }),
    );
  }
});

// Export for global use
window.targetUITokenManager = targetUITokenManager;
