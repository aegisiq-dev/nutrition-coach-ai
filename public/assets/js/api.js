/**
 * AegisIQ Stock Ledger - API Wrapper
 * Centralized API request handler with auth headers and error handling
 */

const API = {
  /**
   * Make an authenticated API request
   * @param {string} path - API endpoint path
   * @param {object} options - Fetch options
   * @returns {Promise<object>} Response data
   */
  async request(path, options = {}) {
    const token = Auth.getToken();
    
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      },
      ...options
    };

    try {
      const res = await fetch(`${CONFIG.API_BASE_URL}${path}`, config);

      // Handle 401 - session expired
      if (res.status === 401) {
        Auth.logout();
        return null;
      }

      const data = await res.json();
      
      if (!res.ok || data.success === false) {
        throw new Error(data.error || 'API Error');
      }
      
      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  },

  /**
   * GET request
   */
  async get(path) {
    return this.request(path, { method: 'GET' });
  },

  /**
   * POST request
   */
  async post(path, body) {
    return this.request(path, {
      method: 'POST',
      body: JSON.stringify(body)
    });
  },

  /**
   * PUT request
   */
  async put(path, body) {
    return this.request(path, {
      method: 'PUT',
      body: JSON.stringify(body)
    });
  },

  /**
   * DELETE request
   */
  async delete(path) {
    return this.request(path, { method: 'DELETE' });
  }
};

// Make globally available
window.API = API;
