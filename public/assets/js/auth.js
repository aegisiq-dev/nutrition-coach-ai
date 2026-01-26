/**
 * AegisIQ Stock Ledger - Authentication Module
 * Login/register/logout, token handling, access control
 */

const Auth = {
  /**
   * Get current auth token
   */
  getToken() {
    return localStorage.getItem(CONFIG.storage.authToken);
  },

  /**
   * Get current user object
   */
  getUser() {
    const userStr = localStorage.getItem(CONFIG.storage.user);
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    return !!this.getToken() && !!this.getUser();
  },

  /**
   * Check if current user is SUPER_ADMIN
   */
  isSuperAdmin() {
    const user = this.getUser();
    return user?.role === CONFIG.roles.SUPER_ADMIN;
  },

  /**
   * Check if current user is ADMIN or higher
   */
  isAdmin() {
    const user = this.getUser();
    return user?.role === CONFIG.roles.SUPER_ADMIN || user?.role === CONFIG.roles.ADMIN;
  },

  /**
   * Check if user has any of the specified roles
   */
  hasRole(roles) {
    const user = this.getUser();
    if (!user) return false;
    return roles.includes(user.role);
  },

  /**
   * Get user's entity ID
   */
  getEntityId() {
    const user = this.getUser();
    return user?.entity_id;
  },

  /**
   * Set authentication data
   */
  setAuth(token, user) {
    localStorage.setItem(CONFIG.storage.authToken, token);
    localStorage.setItem(CONFIG.storage.user, JSON.stringify(user));
  },

  /**
   * Clear authentication and redirect to login
   */
  logout() {
    localStorage.removeItem(CONFIG.storage.authToken);
    localStorage.removeItem(CONFIG.storage.user);
    window.location.href = CONFIG.routes.login;
  },

  /**
   * Require authentication - redirect to login if not authenticated
   */
  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = CONFIG.routes.login;
      return false;
    }
    return true;
  },

  /**
   * Require admin role - redirect if not admin
   */
  requireAdmin() {
    if (!this.isAuthenticated()) {
      window.location.href = CONFIG.routes.login;
      return false;
    }
    if (!this.isAdmin()) {
      window.location.href = CONFIG.routes.app;
      return false;
    }
    return true;
  },

  /**
   * Require super admin role
   */
  requireSuperAdmin() {
    if (!this.isAuthenticated()) {
      window.location.href = CONFIG.routes.login;
      return false;
    }
    if (!this.isSuperAdmin()) {
      window.location.href = CONFIG.routes.app;
      return false;
    }
    return true;
  },

  /**
   * Login with email and password
   */
  async login(email, password) {
    const response = await fetch(`${CONFIG.API_BASE_URL}/auth?action=login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    
    if (data.success) {
      this.setAuth(data.token, data.user);
      return { success: true, user: data.user };
    }
    
    return { success: false, error: data.error || 'Login failed' };
  },

  /**
   * Register new user
   */
  async register(email, password, fullName) {
    const response = await fetch(`${CONFIG.API_BASE_URL}/auth?action=register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, full_name: fullName })
    });
    
    const data = await response.json();
    
    if (data.success) {
      this.setAuth(data.token, data.user);
      return { success: true, user: data.user };
    }
    
    return { success: false, error: data.error || 'Registration failed' };
  }
};

// Make globally available
window.Auth = Auth;
