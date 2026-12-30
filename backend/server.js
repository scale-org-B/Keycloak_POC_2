const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch'); 
const app = express();
const PORT = 2800;

// Configuration
const JHIPSTER_API_URL = 'http://localhost:4000';

// Middleware
app.use(cors({
    origin: ['http://localhost:2700', 'http://localhost:9000'],
    credentials: true
})); // Enable CORS for specific origins
app.use(express.json()); // Parse JSON bodies

// Sample countries data
const countries = [
    "India",
    "United States",
    "United Kingdom", 
    "Germany",
    "France",
    "Japan",
    "Australia",
    "Canada",
    "Brazil",
    "China",
    "Italy",
    "Spain",
    "Netherlands",
    "Sweden",
    "Norway"
];

// Routes

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Countries Backend API is running',
        port: PORT,
        timestamp: new Date().toISOString()
    });
});

// Authentication middleware
async function validateToken(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'No valid authorization header found',
                error: 'Missing or invalid Authorization header'
            });
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix
        console.log(`🔐 Validating token with JHipster: ${token}`);

        // Validate token with JHipster backend
        const response = await fetch(`${JHIPSTER_API_URL}/api/account`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.status === 200) {
            // 200 OK with user data means authenticated
            const userData = await response.json();
            console.log('✅ Token validated successfully with JHipster');
            console.log(`👤 User: ${userData.login || 'Unknown'}`);
            req.user = {
                authenticated: true,
                token: token,
                userInfo: userData
            };
            next();
        } else if (response.status === 401) {
            console.log('❌ Token validation failed - Unauthorized');
            return res.status(401).json({
                success: false,
                message: 'Authentication failed',
                error: 'Invalid or expired token'
            });
        } else {
            console.log(`❌ Unexpected response from JHipster: ${response.status}`);
            return res.status(500).json({
                success: false,
                message: 'Authentication service error',
                error: `Unexpected response: ${response.status}`
            });
        }
    } catch (error) {
        console.error('❌ Token validation error:', error);
        return res.status(500).json({
            success: false,
            message: 'Authentication service error',
            error: error.message
        });
    }
}

// Get all countries (protected endpoint)
app.get('/api/countries', validateToken, (req, res) => {
    console.log(`📋 Authenticated Countries API called at ${new Date().toISOString()}`);
    console.log(`👤 User authenticated: ${req.user.authenticated}`);

    res.json({
        success: true,
        message: 'Countries retrieved successfully',
        data: countries,
        count: countries.length,
        timestamp: new Date().toISOString(),
        authenticated: true
    });
});

// Get specific country by index
app.get('/api/countries/:index', (req, res) => {
    const index = parseInt(req.params.index);
    
    if (index < 0 || index >= countries.length) {
        return res.status(404).json({
            success: false,
            message: 'Country not found',
            error: `Index ${index} is out of range (0-${countries.length - 1})`
        });
    }
    
    res.json({
        success: true,
        message: 'Country retrieved successfully',
        data: {
            index: index,
            country: countries[index]
        },
        timestamp: new Date().toISOString()
    });
});

// API info endpoint
app.get('/api', (req, res) => {
    res.json({
        message: 'Countries Backend API Server',
        version: '1.0.0',
        endpoints: {
            health: '/health',
            countries: '/api/countries',
            specificCountry: '/api/countries/:index'
        },
        port: PORT
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint not found',
        availableEndpoints: [
            'GET /api',
            'GET /health', 
            'GET /api/countries',
            'GET /api/countries/:index'
        ]
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: err.message
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Countries Backend API is running on http://localhost:${PORT}`);
    console.log(`📋 Countries endpoint: http://localhost:${PORT}/api/countries`);
    console.log(`🔍 Health check: http://localhost:${PORT}/health`);
    console.log(`📖 API docs: http://localhost:${PORT}/api`);
});
