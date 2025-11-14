// Authentication utility functions

const AUTH_TOKEN_KEY = 'conest_auth_token';
const USER_KEY = 'conest_user';

// Store token in localStorage
function setAuthToken(token) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

// Get token from localStorage
function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

// Remove token from localStorage
function removeAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// Store user info
function setUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

// Get user info
function getUser() {
  const userStr = localStorage.getItem(USER_KEY);
  return userStr ? JSON.parse(userStr) : null;
}

// Check if user is authenticated
function isAuthenticated() {
  return !!getAuthToken();
}

// Make authenticated API request
async function fetchWithAuth(url, options = {}) {
  const token = getAuthToken();
  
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
    removeAuthToken();
    window.location.href = '/';
    return;
  }

  return response;
}

// Redirect to dashboard if already logged in
function redirectIfAuthenticated() {
  if (isAuthenticated()) {
    window.location.href = '/dashboard';
  }
}

// Redirect to login if not authenticated
function requireAuth() {
  if (!isAuthenticated()) {
    window.location.href = '/';
  }
}
