# Countries Frontend - Port 2700

Frontend UI application that displays countries from Backend API.

## 🚀 Quick Start

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the frontend server
npm start
```

The frontend will be available at: **http://localhost:2700**

## 🌐 Features

- **Beautiful UI** - Interactive web page to display countries
- **Responsive Design** - Works on mobile and desktop
- **Grid Layout** - Countries displayed in cards
- **Loading States** - User-friendly feedback
- **Error Handling** - Clear error messages
- **Cross-Origin Requests** - Calls Backend API on port 2800

## 🔗 Backend Integration

The frontend calls the Backend API running on port 2800:
- **Backend URL**: `http://localhost:2800`
- **Countries Endpoint**: `/api/countries`

## 🧪 Test the Frontend

1. **Start Backend first**: Make sure Backend API is running on port 2800
2. **Start Frontend**: Run `npm start` in frontend directory
3. **Open browser**: Go to `http://localhost:2700`
4. **Click "Load Countries"**: See countries fetched from Backend API

## 📁 Project Structure

```
frontend/
├── package.json          # Dependencies
├── server.js             # Express server for UI
├── public/
│   ├── index.html        # Main UI page
│   └── app.js            # Frontend JavaScript
└── README.md             # This file
```

## ✨ UI Features

- **🎨 Beautiful Design** - Gradient background, cards, hover effects
- **📱 Responsive** - Works on mobile and desktop
- **🔄 Loading States** - Shows spinner while fetching
- **❌ Error Handling** - User-friendly error messages
- **📋 Grid Layout** - Countries displayed in organized cards
- **🎯 Interactive** - Click button to load countries from Backend
