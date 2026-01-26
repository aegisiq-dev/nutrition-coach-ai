/**
 * AegisIQ Stock Ledger - Configuration
 * API base URL and environment toggles
 */

const CONFIG = {
  // Environment detection
  isDev: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1',
  
  // API Base URL - auto-detect local vs production
  get API_BASE_URL() {
    return this.isDev ? 'http://localhost:8888/api' : '/.netlify/functions';
  },
  
  // App routes
  routes: {
    login: '/login.html',
    app: '/app.html',
    admin: '/admin.html',
    home: '/index.html'
  },
  
  // Session storage keys
  storage: {
    authToken: 'auth_token',
    user: 'user'
  },
  
  // Role constants
  roles: {
    SUPER_ADMIN: 'SUPER_ADMIN',
    ADMIN: 'ADMIN',
    USER: 'USER'
  },
  
  // Stock types
  stockTypes: {
    COMMON: 'COMMON',
    PREFERRED: 'PREFERRED',
    WARRANT: 'WARRANT',
    OPTION: 'OPTION'
  },
  
  // Transaction types
  transactionTypes: {
    ISSUANCE: 'ISSUANCE',
    TRANSFER: 'TRANSFER',
    CANCELLATION: 'CANCELLATION',
    FORFEITURE: 'FORFEITURE',
    CONVERSION: 'CONVERSION'
  }
};

// Make globally available
window.CONFIG = CONFIG;
