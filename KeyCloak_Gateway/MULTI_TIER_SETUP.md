# Multi-Tier Authentication Setup Guide

## Architecture Overview

```
Port 9000 (JHipster) → IndexedDB → Port 2700 (Frontend) → Port 2800 (Business API) → Port 4000 (Security Server) → Keycloak
```

## Flow Explanation

1. **User authenticates** on Port 9000 (JHipster)
2. **Token stored** in IndexedDB for cross-origin sharing
3. **Frontend (2700)** retrieves token from IndexedDB
4. **Frontend calls** Business API on Port 2800
5. **Business API validates** token with Security Server (Port 4000)
6. **Security Server validates** with Keycloak
7. **Response flows back** through the chain

## Setup Instructions

### 1. Start Keycloak (Port 7080)
```bash
cd KeyCloak_Gateway
docker-compose -f src/main/docker/keycloak.yml up
```

### 2. Start JHipster Security Server (Port 4000)
```bash
cd KeyCloak_Gateway
./mvnw spring-boot:run
```
*Note: This will actually run on port 9000, but the security endpoints are what matter*

### 3. Start Business API Server (Port 2800)
```bash
cd KeyCloak_Gateway

# Install dependencies
npm install express cors node-fetch

# Start the API server
node api-server-2800.js
```

### 4. Start Frontend UI (Port 2700)
```bash
# In a new terminal, serve the frontend
cd KeyCloak_Gateway
python -m http.server 2700
# or
npx serve -p 2700 .
```

## Testing the Complete Flow

### Step 1: Authenticate
1. Visit `http://localhost:9000`
2. Click "Login & Go to App"
3. Login with Keycloak (admin/admin)
4. You'll be redirected to `http://localhost:2700`

### Step 2: Test API Calls
On the Port 2700 frontend, you can test:

#### Direct Authentication Test
- **Button**: "Test Direct Auth (Port 4000)"
- **Flow**: Port 2700 → Port 4000 (direct)
- **Purpose**: Verify token works directly with security server

#### Business API Test
- **Button**: "Test Business API (Port 2800)"
- **Flow**: Port 2700 → Port 2800 → Port 4000 → Port 2800 → Port 2700
- **Purpose**: Test the complete multi-tier validation

#### Create Business Data
- **Button**: "Create Business Data"
- **Flow**: POST request through the same chain
- **Purpose**: Test authenticated data creation

#### Get User Data
- **Button**: "Get User Data"
- **Flow**: GET user-specific data through the chain
- **Purpose**: Test user context propagation

## API Endpoints (Port 2800)

### Health Check (No Auth Required)
```
GET http://localhost:2800/health
```

### Business Endpoints (Auth Required)
```
GET    http://localhost:2800/api/business-data     # Get business data
POST   http://localhost:2800/api/business-data     # Create business record
PUT    http://localhost:2800/api/business-data/:id # Update business record
DELETE http://localhost:2800/api/business-data/:id # Delete business record
GET    http://localhost:2800/api/user-data         # Get user-specific data
```

## How Token Validation Works

### 1. Frontend (Port 2700) Makes Request
```javascript
// Axios automatically adds token from IndexedDB
axios.get('http://localhost:2800/api/business-data')
// Headers: { Authorization: "Bearer eyJhbGciOiJSUzI1NiIs..." }
```

### 2. Business API (Port 2800) Validates Token
```javascript
// Extract token from request
const token = req.headers.authorization.substring(7);

// Validate with Security Server
const response = await fetch('http://localhost:4000/api/authenticate', {
    headers: { 'Authorization': `Bearer ${token}` }
});

if (response.status === 204) {
    // Token valid - proceed with business logic
    next();
} else {
    // Token invalid - return 401
    res.status(401).json({ error: 'Authentication failed' });
}
```

### 3. Security Server (Port 4000) Validates with Keycloak
- Verifies JWT signature with Keycloak public keys
- Checks token expiration, issuer, audience
- Returns 204 (success) or 401 (failure)

## IndexedDB Token Sharing

### Storage (Port 9000)
```javascript
const tokenData = {
    idToken: "eyJhbGciOiJSUzI1NiIs...",
    userInfo: { preferred_username: "admin", ... },
    expiresAt: 1640995200000,
    sourceOrigin: "http://localhost:9000"
};

await indexedDBTokenManager.storeToken(tokenData);
```

### Retrieval (Port 2700)
```javascript
const tokenData = await targetUITokenManager.getAuthToken();
if (tokenData && !isExpired(tokenData.expiresAt)) {
    // Use token for API calls
    localStorage.setItem('auth_token', tokenData.idToken);
}
```

## Error Handling

### Token Expiration
- **Frontend**: Automatically redirects to Port 9000 for re-authentication
- **Business API**: Returns 401, frontend handles redirect
- **Security Server**: Returns 401 for expired tokens

### Service Unavailable
- **Business API**: Returns 500 if Security Server is down
- **Frontend**: Shows appropriate error messages

## Debugging

### Check Token Status
Use the "Show Debug Info" button on Port 2700 to see:
- Local storage token status
- IndexedDB token status
- Token expiration times
- Source origins

### Server Logs
- **Port 2800**: Shows token validation requests and results
- **Port 4000**: Shows authentication attempts
- **Port 7080**: Keycloak logs show token generation and validation

## Security Features

1. **Token Expiration**: Automatic cleanup of expired tokens
2. **Cross-Origin Validation**: Each service validates independently
3. **User Context**: User information propagated through the chain
4. **Error Propagation**: Authentication failures bubble up correctly
5. **CORS Protection**: Proper CORS configuration for cross-origin requests

## Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure all servers have proper CORS configuration
2. **Token Not Found**: Check IndexedDB storage and retrieval
3. **401 Errors**: Verify token format and expiration
4. **Service Down**: Check if all required services are running

### Port Status Check
```bash
# Check if services are running
netstat -tulpn | grep :7080  # Keycloak
netstat -tulpn | grep :9000  # JHipster
netstat -tulpn | grep :4000  # Security Server (if separate)
netstat -tulpn | grep :2800  # Business API
netstat -tulpn | grep :2700  # Frontend
```

This setup provides a complete multi-tier authentication system with proper token validation and user context propagation!
