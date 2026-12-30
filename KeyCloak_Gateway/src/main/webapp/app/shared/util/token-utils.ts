/**
 * Utility functions for managing JWT tokens in cookies
 */

const ACCESS_TOKEN_KEY = 'access_token';
const TOKEN_TYPE_KEY = 'token_type';
const TOKEN_EXPIRES_AT_KEY = 'token_expires_at';

/**
 * Cookie utility functions
 */
const setCookie = (name: string, value: string, expirationTime?: number): void => {
  let cookieString = `${name}=${encodeURIComponent(value)}; path=/; SameSite=Strict`;

  if (expirationTime) {
    const expirationDate = new Date(expirationTime);
    cookieString += `; expires=${expirationDate.toUTCString()}`;
  }

  // Add Secure flag in production (HTTPS)
  if (window.location.protocol === 'https:') {
    cookieString += '; Secure';
  }

  document.cookie = cookieString;
};

const getCookie = (name: string): string | null => {
  const nameEQ = name + '=';
  const ca = document.cookie.split(';');

  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) {
      return decodeURIComponent(c.substring(nameEQ.length, c.length));
    }
  }
  return null;
};

const deleteCookie = (name: string): void => {
  document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC; SameSite=Strict`;
};

export interface TokenInfo {
  access_token: string;
  token_type?: string;
  expires_in?: number;
  expires_at?: number;
}

/**
 * Store JWT token information in cookies
 */
export const storeToken = (tokenInfo: TokenInfo): void => {
  try {
    if (tokenInfo.access_token) {
      let expirationTime: number | undefined;

      if (tokenInfo.expires_in) {
        expirationTime = new Date().getTime() + tokenInfo.expires_in * 1000;
      } else if (tokenInfo.expires_at) {
        expirationTime = tokenInfo.expires_at * 1000;
      }

      // Store in cookies (existing functionality)
      setCookie(ACCESS_TOKEN_KEY, tokenInfo.access_token, expirationTime);

      if (tokenInfo.token_type) {
        setCookie(TOKEN_TYPE_KEY, tokenInfo.token_type, expirationTime);
      }

      if (expirationTime) {
        setCookie(TOKEN_EXPIRES_AT_KEY, expirationTime.toString(), expirationTime);
      }

      // ALSO store in localStorage for IndexedDB cross-origin sharing
      localStorage.setItem('access_token', tokenInfo.access_token);

      if (tokenInfo.token_type) {
        localStorage.setItem('token_type', tokenInfo.token_type);
      }

      if (expirationTime) {
        localStorage.setItem('token_expires_at', expirationTime.toString());
      }

      console.warn('JWT token stored successfully in cookies and localStorage');
    } else {
      console.warn('No access_token provided to store');
    }
  } catch (error) {
    console.error('Error storing token:', error);
  }
};

/**
 * Retrieve JWT token from cookies
 */
export const getToken = (): string | null => {
  try {
    return getCookie(ACCESS_TOKEN_KEY);
  } catch (error) {
    console.error('Error retrieving token from cookies:', error);
    return null;
  }
};

/**
 * Get the full authorization header value (e.g., "Bearer <token>")
 */
export const getAuthorizationHeader = (): string | null => {
  const token = getToken();
  if (!token) {
    return null;
  }

  const tokenType = getCookie(TOKEN_TYPE_KEY) || 'Bearer';
  return `${tokenType} ${token}`;
};

/**
 * Check if the token is expired
 */
export const isTokenExpired = (): boolean => {
  try {
    const expiresAt = getCookie(TOKEN_EXPIRES_AT_KEY);
    if (!expiresAt) {
      return false; // If no expiration info, assume it's still valid
    }

    const expirationTime = parseInt(expiresAt, 10);
    const currentTime = new Date().getTime();

    return currentTime >= expirationTime;
  } catch (error) {
    console.error('Error checking token expiration:', error);
    return true; // Assume expired if there's an error
  }
};

/**
 * Check if a valid token exists in cookies
 */
export const hasValidToken = (): boolean => {
  const token = getToken();
  return token !== null && !isTokenExpired();
};

/**
 * Remove JWT token from cookies
 */
export const removeToken = (): void => {
  try {
    deleteCookie(ACCESS_TOKEN_KEY);
    deleteCookie(TOKEN_TYPE_KEY);
    deleteCookie(TOKEN_EXPIRES_AT_KEY);
    console.warn('JWT token removed from cookies');
  } catch (error) {
    console.error('Error removing token from cookies:', error);
  }
};

/**
 * Get token expiration time in milliseconds
 */
export const getTokenExpirationTime = (): number | null => {
  try {
    const expiresAt = getCookie(TOKEN_EXPIRES_AT_KEY);
    return expiresAt ? parseInt(expiresAt, 10) : null;
  } catch (error) {
    console.error('Error getting token expiration time:', error);
    return null;
  }
};

/**
 * Get remaining time until token expires (in seconds)
 */
export const getTokenRemainingTime = (): number | null => {
  const expirationTime = getTokenExpirationTime();
  if (!expirationTime) {
    return null;
  }

  const currentTime = new Date().getTime();
  const remainingTime = Math.max(0, Math.floor((expirationTime - currentTime) / 1000));

  return remainingTime;
};

/**
 * Fetch and store JWT token from the backend
 */
export const fetchAndStoreToken = async (): Promise<boolean> => {
  try {
    const response = await fetch('/api/auth/token', {
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const tokenInfo: TokenInfo = await response.json();
    storeToken(tokenInfo);
    return true;
  } catch (error) {
    console.error('Error fetching and storing token:', error);
    return false;
  }
};
