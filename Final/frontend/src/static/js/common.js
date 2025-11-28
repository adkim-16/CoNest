// Common functionality for all authenticated pages

// Require authentication
requireAuth();

// Fetch household members
async function getHouseholdMembers() {
  try {
    const response = await fetchWithAuth('/api/users/household/members');
    if (!response || !response.ok) {
      throw new Error('Failed to fetch household members');
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching household members:', error);
    return { householdName: null, memberCount: 0, members: [] };
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const userNameDisplay = document.getElementById('user-name-display');
  const userInitialDisplay = document.getElementById('user-initial-display');
  const logoutButton = document.getElementById('logout-button');
  const householdDisplay = document.querySelectorAll('.household-name-display');

  // Fetch and display user info with household name
  try {
    const response = await fetchWithAuth('/api/auth/me');
    if (response && response.ok) {
      const userData = await response.json();
      
      // Update user info in localStorage
      setUser(userData);
      
      // Display user name
      if (userNameDisplay) {
        userNameDisplay.textContent = userData.firstName || userData.username;
      }
      
      // Display user initial
      if (userInitialDisplay) {
        const initial = (userData.firstName || userData.username).charAt(0).toUpperCase();
        userInitialDisplay.textContent = initial;
      }
      
      // Display household name
      if (householdDisplay.length > 0 && userData.householdName) {
        householdDisplay.forEach(element => {
          element.textContent = userData.householdName;
        });
      }
    }
  } catch (error) {
    console.error('Error fetching user info:', error);
    // Fallback to stored user info
  const user = getUser();
  if (user) {
    if (userNameDisplay) {
      userNameDisplay.textContent = user.firstName || user.username;
    }
    if (userInitialDisplay) {
      const initial = (user.firstName || user.username).charAt(0).toUpperCase();
      userInitialDisplay.textContent = initial;
      }
      if (householdDisplay.length > 0 && user.householdName) {
        householdDisplay.forEach(element => {
          element.textContent = user.householdName;
        });
      }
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
