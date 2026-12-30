import {
  storeToken,
  getToken,
  getAuthorizationHeader,
  isTokenExpired,
  hasValidToken,
  removeToken,
  getTokenExpirationTime,
  getTokenRemainingTime,
  TokenInfo,
} from './token-utils';

// Mock document.cookie
let mockCookies: Record<string, string> = {};

Object.defineProperty(document, 'cookie', {
  get() {
    return Object.entries(mockCookies)
      .map(([key, value]) => `${key}=${value}`)
      .join('; ');
  },
  set(cookieString: string) {
    const [nameValue] = cookieString.split(';');
    const [name, value] = nameValue.split('=');
    if (value && value !== '' && !cookieString.includes('expires=Thu, 01 Jan 1970')) {
      mockCookies[name.trim()] = decodeURIComponent(value);
    } else {
      delete mockCookies[name.trim()];
    }
  },
  configurable: true,
});

const clearMockCookies = () => {
  mockCookies = {};
};

describe('Token Utils', () => {
  beforeEach(() => {
    clearMockCookies();
    jest.clearAllMocks();
  });

  describe('storeToken', () => {
    it('should store token information in cookies', () => {
      const tokenInfo: TokenInfo = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600,
      };

      storeToken(tokenInfo);

      expect(mockCookies['access_token']).toBe('test-token');
      expect(mockCookies['token_type']).toBe('Bearer');
      expect(mockCookies['token_expires_at']).toBeTruthy();
    });

    it('should handle token without expiration', () => {
      const tokenInfo: TokenInfo = {
        access_token: 'test-token',
        token_type: 'Bearer',
      };

      storeToken(tokenInfo);

      expect(mockCookies['access_token']).toBe('test-token');
      expect(mockCookies['token_type']).toBe('Bearer');
      expect(mockCookies['token_expires_at']).toBeUndefined();
    });
  });

  describe('getToken', () => {
    it('should retrieve token from cookies', () => {
      mockCookies['access_token'] = 'test-token';

      const token = getToken();

      expect(token).toBe('test-token');
    });

    it('should return null when no token exists', () => {
      const token = getToken();

      expect(token).toBeNull();
    });
  });

  describe('getAuthorizationHeader', () => {
    it('should return formatted authorization header', () => {
      mockCookies['access_token'] = 'test-token';
      mockCookies['token_type'] = 'Bearer';

      const header = getAuthorizationHeader();

      expect(header).toBe('Bearer test-token');
    });

    it('should use default Bearer type when not specified', () => {
      mockCookies['access_token'] = 'test-token';

      const header = getAuthorizationHeader();

      expect(header).toBe('Bearer test-token');
    });

    it('should return null when no token exists', () => {
      const header = getAuthorizationHeader();

      expect(header).toBeNull();
    });
  });

  describe('isTokenExpired', () => {
    it('should return false when no expiration time is set', () => {
      mockCookies['access_token'] = 'test-token';

      const expired = isTokenExpired();

      expect(expired).toBe(false);
    });

    it('should return false when token is not expired', () => {
      mockCookies['access_token'] = 'test-token';
      const futureTime = new Date().getTime() + 3600000; // 1 hour from now
      mockCookies['token_expires_at'] = futureTime.toString();

      const expired = isTokenExpired();

      expect(expired).toBe(false);
    });

    it('should return true when token is expired', () => {
      mockCookies['access_token'] = 'test-token';
      const pastTime = new Date().getTime() - 3600000; // 1 hour ago
      mockCookies['token_expires_at'] = pastTime.toString();

      const expired = isTokenExpired();

      expect(expired).toBe(true);
    });
  });

  describe('hasValidToken', () => {
    it('should return true when valid token exists', () => {
      mockCookies['access_token'] = 'test-token';
      const futureTime = new Date().getTime() + 3600000;
      mockCookies['token_expires_at'] = futureTime.toString();

      const hasValid = hasValidToken();

      expect(hasValid).toBe(true);
    });

    it('should return false when token is expired', () => {
      mockCookies['access_token'] = 'test-token';
      const pastTime = new Date().getTime() - 3600000;
      mockCookies['token_expires_at'] = pastTime.toString();

      const hasValid = hasValidToken();

      expect(hasValid).toBe(false);
    });

    it('should return false when no token exists', () => {
      const hasValid = hasValidToken();

      expect(hasValid).toBe(false);
    });
  });

  describe('removeToken', () => {
    it('should remove all token-related items from cookies', () => {
      mockCookies['access_token'] = 'test-token';
      mockCookies['token_type'] = 'Bearer';
      mockCookies['token_expires_at'] = '123456789';

      removeToken();

      expect(mockCookies['access_token']).toBeUndefined();
      expect(mockCookies['token_type']).toBeUndefined();
      expect(mockCookies['token_expires_at']).toBeUndefined();
    });
  });

  describe('getTokenRemainingTime', () => {
    it('should return remaining time in seconds', () => {
      const futureTime = new Date().getTime() + 3600000; // 1 hour from now
      mockCookies['token_expires_at'] = futureTime.toString();

      const remainingTime = getTokenRemainingTime();

      expect(remainingTime).toBeGreaterThan(3500); // Should be close to 3600 seconds
      expect(remainingTime).toBeLessThanOrEqual(3600);
    });

    it('should return null when no expiration time is set', () => {
      const remainingTime = getTokenRemainingTime();

      expect(remainingTime).toBeNull();
    });

    it('should return 0 when token is expired', () => {
      const pastTime = new Date().getTime() - 3600000; // 1 hour ago
      mockCookies['token_expires_at'] = pastTime.toString();

      const remainingTime = getTokenRemainingTime();

      expect(remainingTime).toBe(0);
    });
  });
});
