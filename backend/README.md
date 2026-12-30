# Countries Backend API - Port 2800

Backend API server for countries data.

## 🚀 Quick Start

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Start the server
npm start
```

The API will be available at: **http://localhost:2800**

## 📋 API Endpoints

### 1. Health Check
```
GET http://localhost:2800/health
```

### 2. Get All Countries
```
GET http://localhost:2800/api/countries
```

### 3. Get Specific Country
```
GET http://localhost:2800/api/countries/:index
```

### 4. API Documentation
```
GET http://localhost:2800/api
```

## 🧪 Test the API

### Using curl:
```bash
# Get all countries
curl http://localhost:2800/api/countries

# Get specific country
curl http://localhost:2800/api/countries/0

# Health check
curl http://localhost:2800/health
```

### Using browser:
- Open `http://localhost:2800/api/countries` for JSON data
- Open `http://localhost:2800/health` for health check

## ✨ Features

- **REST API** - Clean endpoints
- **CORS Enabled** - Cross-origin requests allowed
- **Error Handling** - Proper error responses
- **JSON Responses** - Structured API responses
- **Health Check** - Monitor API status
- **15 Countries** - Sample data included
