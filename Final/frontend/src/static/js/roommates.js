// Fetch and display roommates data from the database
async function loadRoommatesData() {
  try {
    // Fetch current user info
    const userResponse = await fetchWithAuth('/api/auth/me');
    let currentUserId = null;
    if (userResponse && userResponse.ok) {
      const userData = await userResponse.json();
      currentUserId = userData.id;
      
      // Update profile section
      const profileDisplayName = document.getElementById('profile-display-name');
      const profileDisplayEmail = document.getElementById('profile-display-email');
      const profileMemberSince = document.getElementById('profile-member-since');
      const profileNameInput = document.getElementById('profile-name-input');
      const profileEmailInput = document.getElementById('profile-email-input');
      const profileInitialDisplay = document.getElementById('profile-initial-display');
      const adminBadge = document.getElementById('admin-badge');
      
      const fullName = userData.firstName 
        ? `${userData.firstName} ${userData.lastName || ''}`.trim()
        : userData.username;

      if (profileDisplayName) {
        profileDisplayName.textContent = fullName;
      }
      if (profileDisplayEmail) {
        profileDisplayEmail.textContent = userData.email || 'No email';
      }
      if (profileMemberSince && userData.dateCreated) {
        const joined = new Date(userData.dateCreated);
        if (!isNaN(joined.getTime())) {
          const formatted = joined.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          });
          profileMemberSince.textContent = `Member since ${formatted}`;
        }
      }

      if (profileNameInput) {
        profileNameInput.value = fullName;
      }
      
      if (profileEmailInput) {
        profileEmailInput.value = userData.email || 'No email';
      }
      
      if (profileInitialDisplay) {
        const name = userData.firstName || userData.username;
        profileInitialDisplay.textContent = name.charAt(0).toUpperCase();
      }
      
      // Show admin badge if user is admin (will be updated after fetching household members)
      if (adminBadge) {
        adminBadge.classList.add('hidden');
      }
    }
    
    // Fetch household members
    const membersResponse = await fetchWithAuth('/api/users/household/members');
    if (!membersResponse) {
      console.error('No response from server');
      return;
    }
    
    if (!membersResponse.ok) {
      const errorData = await membersResponse.json().catch(() => ({}));
      console.error('Household members API error:', {
        status: membersResponse.status,
        statusText: membersResponse.statusText,
        error: errorData
      });
      return;
    }
    
    const membersData = await membersResponse.json();
    const householdName = membersData.householdName || 'No household';
    const householdId = membersData.householdId || null;
    const inviteCode = membersData.inviteCode || null;
    const currentUserRole = membersData.currentUserRole || 'member';
    const memberCount = membersData.memberCount || 0;
    const members = membersData.members || [];
    
    // Update admin badge
    const adminBadge = document.getElementById('admin-badge');
    if (adminBadge) {
      if (currentUserRole === 'admin') {
        adminBadge.classList.remove('hidden');
      } else {
        adminBadge.classList.add('hidden');
      }
    }
    
    // Update household info
    const householdNameDisplay = document.getElementById('household-name-display');
    const householdMemberCount = document.getElementById('household-member-count');
    const householdInviteCode = document.getElementById('household-invite-code');
    const roommatesCount = document.getElementById('roommates-count');
    
    if (householdNameDisplay) {
      householdNameDisplay.textContent = householdName;
    }
    if (householdMemberCount) {
      householdMemberCount.textContent = `${memberCount} member${memberCount !== 1 ? 's' : ''}`;
    }
    if (householdInviteCode) {
      householdInviteCode.value = inviteCode || 'No code available';
    }
    if (roommatesCount) {
      roommatesCount.textContent = memberCount;
    }
    
    // Render roommates list
    const roommatesListDiv = document.getElementById('roommates-list');
    if (roommatesListDiv) {
      roommatesListDiv.innerHTML = '';
      
      if (members.length === 0) {
        roommatesListDiv.innerHTML = '<p class="text-sm text-gray-500 py-4">No roommates found.</p>';
      } else {
        members.forEach((member) => {
          const memberRow = document.createElement('div');
          memberRow.className = 'roommate-item-container flex items-center justify-between py-4';
          
          const memberName = member.firstName 
            ? `${member.firstName} ${member.lastName || ''}`.trim()
            : member.username;
          const initial = memberName.charAt(0).toUpperCase();
          const isAdmin = member.role === 'admin';
          const isCreator = member.isCreator;
          
          // Format date joined (using dateCreated as proxy)
          let dateJoined = 'N/A';
          if (member.dateCreated) {
            const date = new Date(member.dateCreated);
            if (!isNaN(date.getTime())) {
              dateJoined = date.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              });
            }
          }
          
          // Check if this is the current user
          const isCurrentUser = currentUserId && String(member.id) === String(currentUserId);
          
          memberRow.innerHTML = `
            <div class="flex items-center space-x-4">
              <div class="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-sm font-semibold text-gray-700">
                ${initial}
              </div>
              <div>
                <p class="text-sm font-medium text-gray-800 flex items-center">
                  ${memberName}
                  ${isAdmin ? '<span class="ml-2 bg-gray-900 text-white text-xs px-2 py-0.5 rounded-full">Admin</span>' : '<span class="ml-2 bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-full">Member</span>'}
                  ${isCreator ? '<span class="ml-2 bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">Creator</span>' : ''}
                </p>
                <p class="text-xs text-gray-500">${member.email || 'No email'}</p>
              </div>
            </div>
            <div class="roommate-item-right flex items-center space-x-4">
              <p class="roommate-joined-date text-xs text-gray-500">Joined: ${dateJoined}</p>
              ${currentUserRole === 'admin' && !isCurrentUser && !isCreator ? `
                <div class="roommate-buttons-container flex items-center space-x-2">
                  ${!isAdmin ? `
                    <button
                      class="text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100 promote-admin-btn"
                      data-member-id="${member.id}"
                      data-member-name="${memberName}"
                    >
                      Make Admin
                    </button>
                  ` : `
                    <button
                      class="text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100 demote-admin-btn"
                      data-member-id="${member.id}"
                      data-member-name="${memberName}"
                    >
                      Remove Admin
                    </button>
                  `}
                  <button
                    class="text-sm border border-red-300 text-red-600 rounded-md py-1 px-3 hover:bg-red-50 remove-member-btn"
                    data-member-id="${member.id}"
                    data-member-name="${memberName}"
                  >
                    Remove
                  </button>
                </div>
              ` : ''}
            </div>
          `;
          
          roommatesListDiv.appendChild(memberRow);
        });
        
        // Add event listeners for admin actions
        if (currentUserRole === 'admin') {
          // Promote to admin
          document.querySelectorAll('.promote-admin-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
              const memberId = btn.getAttribute('data-member-id');
              const memberName = btn.getAttribute('data-member-name');
              if (confirm(`Make ${memberName} an admin?`)) {
                await updateMemberRole(memberId, 'admin');
              }
            });
          });
          
          // Demote from admin
          document.querySelectorAll('.demote-admin-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
              const memberId = btn.getAttribute('data-member-id');
              const memberName = btn.getAttribute('data-member-name');
              if (confirm(`Remove admin privileges from ${memberName}?`)) {
                await updateMemberRole(memberId, 'member');
              }
            });
          });
          
          // Remove member
          document.querySelectorAll('.remove-member-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
              const memberId = btn.getAttribute('data-member-id');
              const memberName = btn.getAttribute('data-member-name');
              if (confirm(`Remove ${memberName} from the household?`)) {
                await removeMember(memberId);
              }
            });
          });
        }
      }
    }
  } catch (error) {
    console.error('Error loading roommates data:', error);
    
    const roommatesListDiv = document.getElementById('roommates-list');
    if (roommatesListDiv) {
      roommatesListDiv.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading roommates. Please refresh the page.</p>';
    }
  }
}

// Update member role
async function updateMemberRole(memberId, role) {
  try {
    const response = await fetchWithAuth(`/api/users/household/members/${memberId}/role`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role }),
    });

    if (response && response.ok) {
      // Reload the data
      await loadRoommatesData();
    } else {
      const errorData = await response.json().catch(() => ({}));
      alert(errorData.error || 'Failed to update member role');
    }
  } catch (error) {
    console.error('Error updating member role:', error);
    alert('An error occurred while updating member role');
  }
}

// Remove member from household
async function removeMember(memberId) {
  try {
    const response = await fetchWithAuth(`/api/users/household/members/${memberId}`, {
      method: 'DELETE',
    });

    if (response && response.ok) {
      // Reload the data
      await loadRoommatesData();
    } else {
      const errorData = await response.json().catch(() => ({}));
      alert(errorData.error || 'Failed to remove member');
    }
  } catch (error) {
    console.error('Error removing member:', error);
    alert('An error occurred while removing member');
  }
}

function setupProfileEditing() {
  const editButton = document.getElementById('profile-edit-button');
  const nameInput = document.getElementById('profile-name-input');
  const emailInput = document.getElementById('profile-email-input');
  const displayContainer = document.getElementById('profile-display');
  const editContainer = document.getElementById('profile-edit-form');
  const displayName = document.getElementById('profile-display-name');
  const displayEmail = document.getElementById('profile-display-email');

  if (!editButton || !nameInput || !emailInput || !displayContainer || !editContainer) return;

  let editing = false;

  editButton.addEventListener('click', async (e) => {
    e.preventDefault();

    if (!editing) {
      // Enter edit mode: show inputs, hide display text
      editing = true;
      displayContainer.classList.add('hidden');
      editContainer.classList.remove('hidden');
      editButton.querySelector('span').textContent = 'Save Changes';
      // Seed inputs from display text in case they changed elsewhere
      if (displayName) nameInput.value = displayName.textContent || '';
      if (displayEmail) emailInput.value = displayEmail.textContent || '';
      return;
    }

    // Save mode
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();

    if (!name || !email) {
      alert('Name and email are required.');
      return;
    }

    const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
    if (!emailRegex.test(email)) {
      alert('Please enter a valid email address.');
      return;
    }

    try {
      const response = await fetchWithAuth('/api/users/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        alert(data.error || 'Failed to update profile.');
        return;
      }

      // Update localStorage user if helpers are available
      if (typeof getUser === 'function' && typeof setUser === 'function') {
        const current = getUser() || {};
        setUser({
          ...current,
          email: data.email || email,
          firstName: data.firstName ?? current.firstName,
          lastName: data.lastName ?? current.lastName,
        });
      }

      // Reflect changes in display view
      if (displayName) displayName.textContent = name;
      if (displayEmail) displayEmail.textContent = email;

      editing = false;
      displayContainer.classList.remove('hidden');
      editContainer.classList.add('hidden');
      editButton.querySelector('span').textContent = 'Edit Profile';
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('An error occurred while updating your profile. Please try again.');
    }
  });
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadRoommatesData();
  setupProfileEditing();
});

