import './home.scss';
import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Col, Row, Card, CardBody, CardTitle, Button, Alert } from 'reactstrap';
import { REDIRECT_URL, getLoginUrl } from 'app/shared/util/url-utils';
import { useAppSelector } from 'app/config/store';
import { fetchAndStoreToken } from 'app/shared/util/token-utils';
import { indexedDBTokenManager } from 'app/shared/util/indexeddb-token-manager';

export const Home = () => {
  const account = useAppSelector(state => state.authentication.account);
  const pageLocation = useLocation();
  const navigate = useNavigate();

  // On login, fetch JWT from backend and store in IndexedDB, then redirect to target UI
  useEffect(() => {
    console.warn('🔄 useEffect triggered - account:', account?.login || 'No account');

    if (account && account.login) {
      console.warn('🔐 User authenticated, processing token storage and redirect...');
      console.warn('👤 Account details:', {
        login: account.login,
        id: account.id,
        email: account.email,
        authorities: account.authorities,
      });

      // Use the utility function to fetch and store the JWT token
      fetchAndStoreToken()
        .then(async success => {
          console.warn('📥 fetchAndStoreToken result:', success);

          if (success) {
            console.warn('✅ JWT token successfully fetched and stored in localStorage');

            // Get token from localStorage to store in IndexedDB
            const token = localStorage.getItem('access_token');
            const tokenType = localStorage.getItem('token_type') || 'Bearer';
            const expiresAt = localStorage.getItem('token_expires_at');

            console.warn('🔍 Token details from localStorage:', {
              hasToken: !!token,
              tokenType,
              expiresAt,
              tokenPreview: token ? token.substring(0, 50) + '...' : 'No token',
            });

            if (token && expiresAt) {
              // Store token in IndexedDB for cross-origin sharing
              const tokenData = {
                idToken: token,
                tokenType,
                expiresAt: parseInt(expiresAt, 10),
                userInfo: {
                  sub: account.id || '',
                  preferred_username: account.login,
                  email: account.email || '',
                  name: `${account.firstName || ''} ${account.lastName || ''}`.trim(),
                  roles: account.authorities || [],
                  groups: account.authorities || [],
                },
                targetUI: 'localhost:2700',
              };

              console.warn('💾 Storing token in IndexedDB...');
              const stored = await indexedDBTokenManager.storeToken(tokenData);
              console.warn('📦 IndexedDB storage result:', stored);

              if (stored) {
                console.warn('✅ Token stored in IndexedDB for cross-origin sharing');
              } else {
                console.error('❌ Failed to store token in IndexedDB');
              }
            } else {
              console.warn('⚠️ Missing token or expiration data, cannot store in IndexedDB');
            }

            // Check if user clicked the login button (target UI stored in IndexedDB)
            console.warn('🔍 Checking for UI selection...');
            const uiSelection = await indexedDBTokenManager.getUISelection();
            console.warn('🎯 UI selection found:', uiSelection);

            if (uiSelection && uiSelection.targetUI === 'localhost:2700') {
              await indexedDBTokenManager.clearUISelection();
              console.warn('🔄 Redirecting to localhost:2700 after successful authentication');

              // Get the token to pass to the target UI
              const redirectToken = localStorage.getItem('access_token');
              if (redirectToken) {
                console.warn('🎫 Passing token to target UI via URL parameter');
                // Add a small delay to ensure IndexedDB operations complete
                setTimeout(() => {
                  window.location.href = `http://localhost:2700?token=${encodeURIComponent(redirectToken)}`;
                }, 500);
              } else {
                console.error('❌ No token found to pass to target UI');
                setTimeout(() => {
                  window.location.href = 'http://localhost:2700';
                }, 500);
              }
            } else {
              console.warn('🏠 No specific UI target, checking for default redirect...');
              // Default redirect behavior
              const redirectURL = localStorage.getItem(REDIRECT_URL);
              if (redirectURL) {
                console.warn('🔄 Default redirect to:', redirectURL);
                localStorage.removeItem(REDIRECT_URL);
                window.location.href = `${window.location.origin}${redirectURL}`;
              } else {
                console.warn('ℹ️ No redirect URL found, staying on current page');
              }
            }
          } else {
            console.error('❌ Failed to fetch and store JWT token');
          }
        })
        .catch(err => {
          console.error('❌ Error in token fetch process:', err);
        });
    }
  }, [account]);

  const handleUILogin = async () => {
    // Store target UI in IndexedDB for post-login redirect
    const stored = await indexedDBTokenManager.storeUISelection('localhost:2700', 'http://localhost:2700');

    if (stored) {
      console.warn('🎯 Target UI stored in IndexedDB: localhost:2700, initiating login...');

      navigate(getLoginUrl(), {
        state: { from: pageLocation },
      });
    } else {
      console.error('❌ Failed to store UI selection in IndexedDB');
      // Fallback to localStorage
      localStorage.setItem('TARGET_UI', 'localhost:2700');
      navigate(getLoginUrl(), {
        state: { from: pageLocation },
      });
    }
  };

  return (
    <Row className="mt-5">
      <Col md="12">
        <div className="text-center">
          <h2 className="mb-4">Welcome to JHipster Authentication</h2>

          {account?.login ? (
            <Alert color="success" className="mb-4">
              You are logged in as user &quot;{account.login}&quot;.
              <br />
              <small>Check browser console for debug information.</small>
            </Alert>
          ) : (
            <Alert color="info" className="mb-4">
              Please login to access the application.
              <br />
              <small>After login, check browser console for debug logs.</small>
            </Alert>
          )}

          <Card className="shadow-sm mx-auto" style={{ maxWidth: '400px' }}>
            <CardBody className="text-center">
              <CardTitle tag="h4" className="mb-3">
                Access Application
              </CardTitle>
              <p className="text-muted mb-4">Click below to login and access the application on localhost:2700</p>

              {!account?.login ? (
                <Button color="primary" size="lg" onClick={handleUILogin} className="px-4">
                  🔐 Login & Go to App
                </Button>
              ) : (
                <div>
                  <Button color="success" size="lg" onClick={() => (window.location.href = 'http://localhost:2700')} className="px-4 me-3">
                    🚀 Go to App
                  </Button>
                  <Button color="secondary" size="lg" onClick={() => (window.location.href = '/logout')} className="px-4">
                    🚪 Logout
                  </Button>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </Col>
    </Row>
  );
};

export default Home;
