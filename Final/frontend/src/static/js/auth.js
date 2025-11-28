// Authentication utility functions
// Prevent redeclaration errors if script is loaded multiple times
if (typeof window.conestAuthLoaded === 'undefined') {
  window.conestAuthLoaded = true;

  const AUTH_TOKEN_KEY = 'conest_auth_token';
  const USER_KEY = 'conest_user';

  // Store token in localStorage
  window.setAuthToken = function(token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  };

  // Get token from localStorage
  window.getAuthToken = function() {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  };

  // Remove token from localStorage
  window.removeAuthToken = function() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  // Store user info
  window.setUser = function(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  };

  // Get user info
  window.getUser = function() {
    const userStr = localStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  };

  // Check if user is authenticated
  window.isAuthenticated = function() {
    return !!window.getAuthToken();
  };

  // Make authenticated API request
  window.fetchWithAuth = async function(url, options = {}) {
    const token = window.getAuthToken();
    
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    // If unauthorized, redirect to login
    if (response.status === 401) {
      window.removeAuthToken();
      window.location.href = '/';
      return;
    }

    return response;
  };

  // Redirect to dashboard if already logged in
  window.redirectIfAuthenticated = function() {
    if (window.isAuthenticated()) {
      window.location.href = '/dashboard';
    }
  };

  // Redirect to login if not authenticated
  window.requireAuth = function() {
    if (!window.isAuthenticated()) {
      window.location.href = '/';
    }
  };
}
