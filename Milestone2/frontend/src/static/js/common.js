// Common functionality for all authenticated pages

// Require authentication
requireAuth();

document.addEventListener('DOMContentLoaded', () => {
  const userNameDisplay = document.getElementById('user-name-display');
  const userInitialDisplay = document.getElementById('user-initial-display');
  const logoutButton = document.getElementById('logout-button');

  // Display user info
  const user = getUser();
  if (user) {
    if (userNameDisplay) {
      userNameDisplay.textContent = user.firstName || user.username;
    }
    if (userInitialDisplay) {
      const initial = (user.firstName || user.username).charAt(0).toUpperCase();
      userInitialDisplay.textContent = initial;
    }
  }

  // Handle logout
  if (logoutButton) {
    logoutButton.addEventListener('click', async (e) => {
      e.preventDefault();

      try {
        // Call logout endpoint (optional with JWT)
        await fetchWithAuth('/api/auth/logout', {
          method: 'POST',
        });
      } catch (error) {
        console.error('Logout error:', error);
      } finally {
        // Clear local storage and redirect
        removeAuthToken();
        window.location.href = '/';
      }
    });
  }
});
