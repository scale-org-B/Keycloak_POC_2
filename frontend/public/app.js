// Configuration
const API_BASE_URL = 'http://backend.localhost:2800';
const JHIPSTER_API_URL = 'http://api.localhost:4000';

// DOM elements
const statusDiv = document.getElementById('status');
const loadCountriesBtn = document.getElementById('loadCountriesBtn');
const backToJHipsterBtn = document.getElementById('backToJHipsterBtn');
const countriesContainer = document.getElementById('countriesContainer');

// Cookie utility functions for shared domain
function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
}

// IndexedDB utilities for cross-domain token access
const DB_NAME = 'CrossOriginAuthDB';
const STORE_NAME = 'auth_tokens';

async function getTokenFromIndexedDB(tokenId = 'current_auth_token') {
    return new Promise((resolve) => {
        const request = indexedDB.open(DB_NAME, 1);

        request.onsuccess = () => {
            const db = request.result;

            // Check if the object store exists
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                console.warn(`⚠️ Object store '${STORE_NAME}' not found in database '${DB_NAME}'`);
                resolve(null);
                return;
            }

            const transaction = db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const getRequest = store.get(tokenId);

            getRequest.onsuccess = () => {
                const result = getRequest.result;
                if (result && result.expiresAt > Date.now()) {
                    console.log('✅ Valid token found in IndexedDB:', {
                        user: result.userInfo?.preferred_username,
                        expiresIn: Math.round((result.expiresAt - Date.now()) / 1000) + 's'
                    });
                    resolve(result.idToken || result.token);
                } else {
                    console.log('❌ No valid token found in IndexedDB');
                    resolve(null);
                }
            };

            getRequest.onerror = () => {
                console.error('❌ Error reading from IndexedDB:', getRequest.error);
                resolve(null);
            };
        };

        request.onerror = () => {
            console.error('❌ Failed to open IndexedDB:', request.error);
            resolve(null);
        };
    });
}

// Store token in local IndexedDB for future use
async function storeTokenInLocalIndexedDB(token) {
    return new Promise((resolve) => {
        const request = indexedDB.open(DB_NAME, 1);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                store.createIndex('expiresAt', 'expiresAt', { unique: false });
                console.log('📦 Created local IndexedDB store for token storage');
            }
        };

        request.onsuccess = () => {
            const db = request.result;
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);

            // Store token with expiration (assume 1 hour if not specified)
            const expiresAt = Date.now() + (60 * 60 * 1000); // 1 hour
            const tokenData = {
                id: 'current_auth_token',
                idToken: token,
                token: token,
                expiresAt: expiresAt,
                sourceOrigin: 'http://localhost:9000',
                storedAt: Date.now()
            };

            const putRequest = store.put(tokenData);
            putRequest.onsuccess = () => {
                console.log('✅ Token stored in local IndexedDB');
                resolve(true);
            };
            putRequest.onerror = () => {
                console.error('❌ Failed to store token in local IndexedDB');
                resolve(false);
            };
        };

        request.onerror = () => {
            console.error('❌ Failed to open local IndexedDB for storage');
            resolve(false);
        };
    });
}

async function getSharedToken() {
    console.log('🔍 Starting token search...');

    // Try multiple sources for the token

    // 1. Try URL parameters first (from token bridge)
    const urlParams = new URLSearchParams(window.location.search);
    let token = urlParams.get('token');
    console.log('🔍 URL parameter token:', token ? 'Found' : 'Not found');

    if (token) {
        console.log('✅ Found token in URL parameters from port 9000');
        console.log('🎫 Token preview:', token.substring(0, 50) + '...');
        // Store it locally for future use
        localStorage.setItem('ui_auth_token', token);
        console.log('💾 Token stored in localStorage');
        // Also store in local IndexedDB
        const stored = await storeTokenInLocalIndexedDB(token);
        console.log('💾 Token stored in IndexedDB:', stored ? 'Success' : 'Failed');
        // Clean URL
        window.history.replaceState({}, document.title, window.location.pathname);
        console.log('🧹 URL cleaned');
        return token;
    }

    // 2. Try local IndexedDB first (stored from previous URL parameter)
    console.log('🔍 Checking local IndexedDB...');
    if ('indexedDB' in window) {
        token = await getTokenFromIndexedDB('current_auth_token');
        if (token) {
            console.log('✅ Found token in local IndexedDB');
            console.log('🎫 Token preview:', token.substring(0, 50) + '...');
            // Store it locally for future use
            localStorage.setItem('ui_auth_token', token);
            return token;
        } else {
            console.log('❌ No token found in local IndexedDB');
        }
    }

    // 3. Try local storage (previously stored from URL)
    console.log('🔍 Checking localStorage...');
    token = localStorage.getItem('ui_auth_token');

    if (token) {
        console.log('✅ Found token in local storage');
        console.log('🎫 Token preview:', token.substring(0, 50) + '...');
        return token;
    } else {
        console.log('❌ No token found in localStorage');
    }

    // 4. Try cookies (subdomain sharing - if working)
    console.log('🔍 Checking cookies...');
    token = getCookie('access_token') || getCookie('id_token');

    if (token) {
        console.log('✅ Found token in cookies');
        console.log('🎫 Token preview:', token.substring(0, 50) + '...');
        return token;
    } else {
        console.log('❌ No token found in cookies');
    }

    // 5. Try shared localStorage (cross-subdomain sharing)
    console.log('🔍 Checking shared localStorage...');
    token = localStorage.getItem('shared_access_token') || localStorage.getItem('shared_id_token');

    if (token) {
        console.log('✅ Found token in shared localStorage');
        console.log('🎫 Token preview:', token.substring(0, 50) + '...');
        return token;
    } else {
        console.log('❌ No token found in shared localStorage');
    }

    console.log('❌ No token found in any source');
    return null;
}

// Utility functions
function updateStatus(message, type = 'info') {
    statusDiv.className = `status ${type}`;
    statusDiv.innerHTML = message;
}

function showLoading(button, text = 'Loading...') {
    button.disabled = true;
    button.innerHTML = `<span class="loading"></span>${text}`;
}

function hideLoading(button, text) {
    button.disabled = false;
    button.innerHTML = text;
}

// Load countries from Backend API with authentication
async function loadCountries() {
    showLoading(loadCountriesBtn, 'Loading Countries...');
    updateStatus('🔄 Checking authentication and fetching countries...', 'info');

    try {
        console.log('🚀 Starting loadCountries function...');
        // Get shared authentication token (now async)
        const token = await getSharedToken();

        if (!token) {
            console.error('❌ No token found for API call');
            throw new Error('No authentication token found. Please login to JHipster first at app.localhost:9000');
        }

        console.log('🔑 Found shared token for API call:', token.substring(0, 50) + '...');
        updateStatus('🔄 Fetching countries from Backend API with authentication...', 'info');

        const response = await fetch(`${API_BASE_URL}/api/countries`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                throw new Error('Authentication failed. Please login to JHipster first at app.localhost:9000');
            }
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();

        if (result.success && result.data) {
            displayCountries(result.data);
            updateStatus(`✅ Successfully loaded ${result.count} countries with authentication!`, 'success');
        } else {
            throw new Error('Invalid response format');
        }

    } catch (error) {
        console.error('Failed to load countries:', error);
        updateStatus(`❌ ${error.message}`, 'error');
        countriesContainer.innerHTML = '';
    } finally {
        hideLoading(loadCountriesBtn, '📋 Load Countries');
    }
}

// Display countries in grid
function displayCountries(countries) {
    countriesContainer.innerHTML = '';
    
    countries.forEach((country, index) => {
        const countryCard = document.createElement('div');
        countryCard.className = 'country-card';
        
        countryCard.innerHTML = `
            <div class="country-number">Country #${index + 1}</div>
            <div class="country-name">${country}</div>
        `;
        
        countriesContainer.appendChild(countryCard);
    });
}

// Navigation function
function backToJHipster() {
    window.location.href = 'http://app.localhost:9000';
}

// Event listeners
loadCountriesBtn.addEventListener('click', loadCountries);
backToJHipsterBtn.addEventListener('click', backToJHipster);

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🌍 Countries Frontend loaded on ui.localhost:2700');
    console.log('🔗 Backend API URL:', API_BASE_URL);
    console.log('🔗 JHipster API URL:', JHIPSTER_API_URL);

    // Check if authentication token is available (now async)
    const token = await getSharedToken();
    if (token) {
        console.log('✅ Shared authentication token found');
        updateStatus('✅ Authentication token found! Click to load countries.', 'success');
    } else {
        console.log('❌ No shared authentication token found');
        updateStatus('❌ No authentication found. Please login to JHipster first at app.localhost:9000', 'error');
    }
});
