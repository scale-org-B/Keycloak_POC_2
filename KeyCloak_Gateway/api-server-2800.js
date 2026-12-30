/**
 * Business API Server - Port 2800
 * This server handles business logic but validates authentication through Port 4000
 */

const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = 2800;

// Security Server URL (Port 4000 - JHipster)
const SECURITY_SERVER_URL = 'http://localhost:4000';

// Enable CORS for frontend (Port 2700)
app.use(
  cors({
    origin: ['http://localhost:2700', 'http://localhost:9000', 'http://localhost:4000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  }),
);

// Parse JSON bodies
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path} - Origin: ${req.get('Origin') || 'N/A'}`);
  next();
});

/**
 * Authentication middleware - validates token with Security Server (Port 4000)
 */
async function validateTokenWithSecurityServer(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ No valid authorization header found');
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
        error: 'Missing or invalid Authorization header',
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    console.log(`🔐 Validating token with Security Server: ${token.substring(0, 50)}...`);

    // Validate token with Security Server (Port 4000) using /api/account endpoint
    const response = await fetch(`${SECURITY_SERVER_URL}/api/account`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.status === 200) {
      // 200 OK with user data means authenticated
      const userInfo = await response.json();
      console.log('✅ Token validated successfully with Security Server');
      console.log(`👤 User authenticated: ${userInfo.login}`);

      req.user = {
        authenticated: true,
        token: token,
        userInfo: userInfo,
      };

      next();
    } else if (response.status === 401) {
      console.log('❌ Token validation failed - Unauthorized');
      return res.status(401).json({
        success: false,
        message: 'Authentication failed',
        error: 'Invalid or expired token',
      });
    } else {
      console.log(`❌ Unexpected response from Security Server: ${response.status}`);
      return res.status(500).json({
        success: false,
        message: 'Authentication service error',
        error: `Security server returned: ${response.status}`,
      });
    }
  } catch (error) {
    console.error('❌ Token validation error:', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication service error',
      error: error.message,
    });
  }
}

// Health check endpoint (no authentication required)
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API Server 2800 is running',
    timestamp: new Date().toISOString(),
    port: PORT,
  });
});

// Business API endpoints (all require authentication)

/**
 * Get countries data - requires authentication
 */
app.get('/api/countries', validateTokenWithSecurityServer, (req, res) => {
  console.log(`🌍 Countries data requested by user: ${req.user.userInfo?.login || 'Unknown'}`);

  // Sample countries data
  const countries = [
    'United States', 'Canada', 'United Kingdom', 'Germany', 'France',
    'Italy', 'Spain', 'Australia', 'Japan', 'South Korea',
    'Brazil', 'Argentina', 'Mexico', 'India', 'China',
    'Russia', 'South Africa', 'Egypt', 'Nigeria', 'Kenya'
  ];

  res.json({
    success: true,
    message: 'Countries retrieved successfully',
    data: countries,
    count: countries.length,
    user: req.user.userInfo?.login || 'Unknown',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Get business data - requires authentication
 */
app.get('/api/business-data', validateTokenWithSecurityServer, (req, res) => {
  console.log(`📊 Business data requested by user: ${req.user.userInfo?.login || 'Unknown'}`);

  // Simulate business logic
  const businessData = {
    id: 1,
    name: 'Sample Business Data',
    description: 'This is protected business data from API server 2800',
    data: [
      { id: 1, value: 'Data Item 1', category: 'Category A' },
      { id: 2, value: 'Data Item 2', category: 'Category B' },
      { id: 3, value: 'Data Item 3', category: 'Category A' },
    ],
    metadata: {
      totalItems: 3,
      lastUpdated: new Date().toISOString(),
      accessedBy: req.user.userInfo?.login || 'Unknown',
    },
  };

  res.json({
    success: true,
    message: 'Business data retrieved successfully',
    data: businessData,
    user: req.user.userInfo?.login || 'Unknown',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Create business record - requires authentication
 */
app.post('/api/business-data', validateTokenWithSecurityServer, (req, res) => {
  console.log(`📝 Creating business record for user: ${req.user.userInfo?.login || 'Unknown'}`);
  console.log('Request body:', req.body);

  // Simulate business logic
  const newRecord = {
    id: Date.now(),
    ...req.body,
    createdBy: req.user.userInfo?.login || 'Unknown',
    createdAt: new Date().toISOString(),
    status: 'active',
  };

  res.status(201).json({
    success: true,
    message: 'Business record created successfully',
    data: newRecord,
    user: req.user.userInfo?.login || 'Unknown',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Update business record - requires authentication
 */
app.put('/api/business-data/:id', validateTokenWithSecurityServer, (req, res) => {
  const recordId = req.params.id;
  console.log(`✏️ Updating business record ${recordId} for user: ${req.user.userInfo?.login || 'Unknown'}`);

  // Simulate business logic
  const updatedRecord = {
    id: recordId,
    ...req.body,
    updatedBy: req.user.userInfo?.login || 'Unknown',
    updatedAt: new Date().toISOString(),
  };

  res.json({
    success: true,
    message: `Business record ${recordId} updated successfully`,
    data: updatedRecord,
    user: req.user.userInfo?.login || 'Unknown',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Delete business record - requires authentication
 */
app.delete('/api/business-data/:id', validateTokenWithSecurityServer, (req, res) => {
  const recordId = req.params.id;
  console.log(`🗑️ Deleting business record ${recordId} for user: ${req.user.userInfo?.login || 'Unknown'}`);

  res.json({
    success: true,
    message: `Business record ${recordId} deleted successfully`,
    deletedBy: req.user.userInfo?.login || 'Unknown',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Get user-specific data - requires authentication
 */
app.get('/api/user-data', validateTokenWithSecurityServer, (req, res) => {
  console.log(`👤 User data requested by: ${req.user.userInfo?.login || 'Unknown'}`);

  res.json({
    success: true,
    message: 'User data retrieved successfully',
    userData: {
      username: req.user.userInfo?.login || 'Unknown',
      email: req.user.userInfo?.email || 'N/A',
      firstName: req.user.userInfo?.firstName || 'N/A',
      lastName: req.user.userInfo?.lastName || 'N/A',
      authorities: req.user.userInfo?.authorities || [],
      lastAccess: new Date().toISOString(),
    },
    timestamp: new Date().toISOString(),
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('❌ Unhandled error:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: error.message,
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.originalUrl,
    timestamp: new Date().toISOString(),
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Business API Server running on http://localhost:${PORT}`);
  console.log(`🔒 Authentication validation through: ${SECURITY_SERVER_URL}`);
  console.log(`🌐 CORS enabled for frontend on port 2700`);
  console.log(`📋 Available endpoints:`);
  console.log(`   GET  /health - Health check`);
  console.log(`   GET  /api/business-data - Get business data`);
  console.log(`   POST /api/business-data - Create business record`);
  console.log(`   PUT  /api/business-data/:id - Update business record`);
  console.log(`   DELETE /api/business-data/:id - Delete business record`);
  console.log(`   GET  /api/user-data - Get user-specific data`);
});

module.exports = app;
