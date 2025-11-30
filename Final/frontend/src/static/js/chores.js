// Update chore status (Completed or Pending)
async function toggleChoreStatus(choreId, newStatus) {
  try {
    const response = await fetchWithAuth(`/api/chores/${choreId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        status: newStatus,
      }),
    });

    if (response && response.ok) {
      // Success - reload chores to reflect the updated status
      await loadChoresData();
    } else {
      const errorData = await response.json();
      alert(`Error updating chore: ${errorData.error || 'Unknown error'}`);
    }
  } catch (error) {
    console.error('Error updating chore status:', error);
    alert('Failed to update chore status. Please try again.');
  }
}

// Fetch and display current week chores and assignment rules
async function loadChoresData() {
  let choresResponse = null;
  let choresData = { data: [] };
  
  try {
    // Fetch current week chores
    choresResponse = await fetchWithAuth('/api/chores/current-week');
    if (choresResponse && choresResponse.ok) {
      choresData = await choresResponse.json();
      const currentWeekChores = document.getElementById('current-week-chores');
      
      if (currentWeekChores) {
        currentWeekChores.innerHTML = '';
        
        if (!choresData.data || choresData.data.length === 0) {
          currentWeekChores.innerHTML = '<p class="text-sm text-gray-500 py-4">No chores assigned for this week.</p>';
        } else {
          choresData.data.forEach((chore) => {
            const choreDiv = document.createElement('div');
            choreDiv.className = 'border rounded-lg p-3 flex justify-between items-center hover:bg-gray-50';
            choreDiv.setAttribute('data-chore-id', chore.id);
            
            const assignedToName = chore.assignedToName || 'Unassigned';
            const status = chore.status || 'Pending';
            
            // Format due date for display
            let dueDateDisplay = 'No due date';
            if (chore.dueDate) {
              try {
                const dueDate = new Date(chore.dueDate);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const dueDateOnly = new Date(dueDate);
                dueDateOnly.setHours(0, 0, 0, 0);
                
                // Format as readable date
                const options = { month: 'short', day: 'numeric', year: 'numeric' };
                dueDateDisplay = dueDate.toLocaleDateString('en-US', options);
              } catch (e) {
                dueDateDisplay = chore.dueDate;
              }
            }
            
            // Determine status styling
            const statusClass = status === 'Completed' 
              ? 'bg-black text-white' 
              : status === 'Overdue'
              ? 'bg-red-200 text-red-700'
              : 'bg-gray-200 text-gray-700';
            
            // Create blue checkbox for marking chore as done/undone
            const isCompleted = status === 'Completed';
            const checkboxId = `chore-checkbox-${chore.id}`;
            
            const toggleCheckbox = `
              <input 
                type="checkbox"
                id="${checkboxId}"
                class="chore-status-checkbox w-3 h-3 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2 cursor-pointer"
                data-chore-id="${chore.id}"
                data-current-status="${status}"
                ${isCompleted ? 'checked' : ''}
                style="accent-color: #2563eb;"
              />
            `;
            
            choreDiv.innerHTML = `
              <div class="flex-1">
                <p class="font-medium text-gray-800">${chore.name}</p>
                <p class="text-xs text-gray-500">
                  Assigned to: ${assignedToName} • Due: ${dueDateDisplay}
                </p>
              </div>
              <div class="flex items-center gap-4">
                <span class="${statusClass} text-xs px-3 py-1 rounded-full">${status}</span>
                ${toggleCheckbox}
              </div>
            `;
            
            currentWeekChores.appendChild(choreDiv);
          });
          
          // Add event listeners for checkbox changes
          const checkboxes = currentWeekChores.querySelectorAll('.chore-status-checkbox');
          checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', async (e) => {
              e.stopPropagation();
              const choreId = checkbox.getAttribute('data-chore-id');
              const isChecked = checkbox.checked;
              // If checked, mark as completed; if unchecked, mark as pending
              const newStatus = isChecked ? 'Completed' : 'Pending';
              await toggleChoreStatus(choreId, newStatus);
            });
          });
        }
      }
    } else {
      const currentWeekChores = document.getElementById('current-week-chores');
      if (currentWeekChores) {
        currentWeekChores.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading chores.</p>';
      }
    }

    // Fetch assignment rules
    const rulesResponse = await fetchWithAuth('/api/chores/assignment-rules');
    if (rulesResponse && rulesResponse.ok) {
      const rulesData = await rulesResponse.json();
      
      const assignmentFrequency = document.getElementById('assignment-frequency');
      const distributionMethod = document.getElementById('distribution-method');
      const nextAssignment = document.getElementById('next-assignment');
      
      if (assignmentFrequency) {
        assignmentFrequency.textContent = rulesData.frequency || 'Weekly (every Sunday)';
      }
      
      if (distributionMethod) {
        distributionMethod.textContent = rulesData.distributionMethod || 'Random (no repeats)';
      }
      
      if (nextAssignment) {
        nextAssignment.textContent = rulesData.nextAssignment || 'N/A';
      }
    } else {
      // Set default values on error
      const assignmentFrequency = document.getElementById('assignment-frequency');
      const distributionMethod = document.getElementById('distribution-method');
      const nextAssignment = document.getElementById('next-assignment');
      
      if (assignmentFrequency) assignmentFrequency.textContent = 'Weekly (every Sunday)';
      if (distributionMethod) distributionMethod.textContent = 'Random (no repeats)';
      if (nextAssignment) nextAssignment.textContent = 'N/A';
    }

    // Load roommate status with chore completion counts
    const householdData = await getHouseholdMembers();
    const roommateStatusDiv = document.getElementById('chores-roommates-status');
    
    if (roommateStatusDiv && householdData.members) {
      roommateStatusDiv.innerHTML = '';
      
      if (householdData.members.length === 0) {
        roommateStatusDiv.innerHTML = '<p class="text-sm text-gray-500 py-4">No roommates found.</p>';
      } else {
        // Calculate chores per roommate
        const memberChores = {};
        householdData.members.forEach((member) => {
          memberChores[member.id] = {
            total: 0,
            completed: 0
          };
        });
        
        // Count total and completed chores for each member
        if (choresData.data && choresData.data.length > 0) {
          choresData.data.forEach((chore) => {
            if (chore.assignedTo && memberChores[chore.assignedTo]) {
              memberChores[chore.assignedTo].total++;
              if (chore.status === 'Completed') {
                memberChores[chore.assignedTo].completed++;
              }
            }
          });
        }
        
        // Display each roommate with their progress
        householdData.members.forEach((member) => {
          const memberDiv = document.createElement('div');
          memberDiv.className = 'border rounded-lg p-3 space-y-2';
          
          const memberName = member.firstName 
            ? `${member.firstName} ${member.lastName || ''}`.trim() 
            : member.username;
          
          const stats = memberChores[member.id] || { total: 0, completed: 0 };
          const completionPercent = stats.total > 0 
            ? (stats.completed / stats.total) * 100 
            : 0;
          
          memberDiv.innerHTML = `
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium text-gray-800">${memberName}</span>
              <span class="text-xs text-gray-500">${stats.completed}/${stats.total} chores completed</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div 
                class="bg-black h-2 rounded-full transition-all duration-300" 
                style="width: ${completionPercent}%"
              ></div>
            </div>
          `;
          
          roommateStatusDiv.appendChild(memberDiv);
        });
      }
    }
  } catch (error) {
    console.error('Error loading chores data:', error);
    
    const currentWeekChores = document.getElementById('current-week-chores');
    if (currentWeekChores) {
      currentWeekChores.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading chores. Please refresh the page.</p>';
    }
    
    const assignmentFrequency = document.getElementById('assignment-frequency');
    const distributionMethod = document.getElementById('distribution-method');
    const nextAssignment = document.getElementById('next-assignment');
    
    if (assignmentFrequency) assignmentFrequency.textContent = 'Error';
    if (distributionMethod) distributionMethod.textContent = 'Error';
    if (nextAssignment) nextAssignment.textContent = 'Error';
  }
}

// Popup functionality for adding chores
let householdMembersData = [];

async function setupAddChorePopup() {
  const addChoreButton = document.getElementById('add-chore-button');
  const addChoreModal = document.getElementById('add-chore-modal');
  const closeChorePopup = document.getElementById('close-chore-popup');
  const cancelChorePopup = document.getElementById('cancel-chore-popup');
  const addChoreForm = document.getElementById('add-chore-form');
  const assignToSelect = document.getElementById('assign-to');

  // Initial load of household members (will be refreshed when popup opens)
  try {
    const householdData = await getHouseholdMembers();
    householdMembersData = householdData.members || [];
  } catch (error) {
    console.error('Error loading household members:', error);
  }

  // Show popup
  async function showPopup() {
    // Refresh household members dropdown each time popup opens
    try {
      const householdData = await getHouseholdMembers();
      householdMembersData = householdData.members || [];
      
      // Populate dropdown
      assignToSelect.innerHTML = '<option value="">Select a household member...</option>';
      householdMembersData.forEach((member) => {
        const memberName = member.firstName 
          ? `${member.firstName} ${member.lastName || ''}`.trim() 
          : member.username;
        const option = document.createElement('option');
        option.value = member.username;
        option.textContent = memberName;
        assignToSelect.appendChild(option);
      });
    } catch (error) {
      console.error('Error loading household members:', error);
    }
    
    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('due-date').setAttribute('min', today);
    // Reset form
    addChoreForm.reset();
    // Show popup
    if (addChoreModal) {
      addChoreModal.classList.remove('hidden');
    }
  }

  // Hide popup
  function hidePopup() {
    if (addChoreModal) {
      addChoreModal.classList.add('hidden');
    }
    if (addChoreForm) {
      addChoreForm.reset();
    }
  }

  // Event listeners
  if (addChoreButton) {
    addChoreButton.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      showPopup();
    });
  }

  if (closeChorePopup) {
    closeChorePopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  if (cancelChorePopup) {
    cancelChorePopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  // Close modal when clicking outside the modal content or on the backdrop
  if (addChoreModal) {
    addChoreModal.addEventListener('click', (e) => {
      // If clicking directly on the modal backdrop (not on the modal card)
      if (e.target === addChoreModal) {
        hidePopup();
      }
    });
  }

  // Handle form submission
  if (addChoreForm) {
    addChoreForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const choreName = document.getElementById('chore-name').value.trim();
      const assignTo = document.getElementById('assign-to').value;
      const dueDate = document.getElementById('due-date').value;
      const isRecurring = document.getElementById('recurring').checked;

      if (!choreName || !assignTo || !dueDate) {
        alert('Please fill in all required fields.');
        return;
      }

      // Create chore data object
      const choreData = {
        title: choreName,
        assignedTo: assignTo,
        deadline: dueDate,
        status: 'Pending',
        recurring: isRecurring,
      };

      // Get assigned to name for display
      const assignedMember = householdMembersData.find(m => m.username === assignTo);
      const assignedToName = assignedMember 
        ? (assignedMember.firstName ? `${assignedMember.firstName} ${assignedMember.lastName || ''}`.trim() : assignedMember.username)
        : assignTo;

      try {
        const response = await fetchWithAuth('/api/chores/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(choreData),
        });

        if (response && response.ok) {
          // Check if request was queued (offline)
          if (response.status === 202 || response.queued) {
            // Request was queued - add to UI immediately with pending indicator
            const pendingChore = {
              ...choreData,
              id: `pending-${Date.now()}`, // Temporary ID
              name: choreName,
              assignedToName: assignedToName,
              dueDate: dueDate,
              pending: true,
            };
            
            // Add to chores list
            const currentWeekChores = document.getElementById('current-week-chores');
            if (currentWeekChores) {
              // Remove "No chores found" message if present
              if (currentWeekChores.innerHTML.includes('No chores found')) {
                currentWeekChores.innerHTML = '';
              }
              
              const choreDiv = document.createElement('div');
              choreDiv.className = 'border rounded-lg p-3 flex justify-between items-center hover:bg-gray-50';
              choreDiv.setAttribute('data-chore-id', pendingChore.id);
              
              // Format due date for display
              let dueDateDisplay = 'No due date';
              if (pendingChore.dueDate) {
                try {
                  const dueDate = new Date(pendingChore.dueDate);
                  const options = { month: 'short', day: 'numeric', year: 'numeric' };
                  dueDateDisplay = dueDate.toLocaleDateString('en-US', options);
                } catch (e) {
                  dueDateDisplay = pendingChore.dueDate;
                }
              }
              
              choreDiv.innerHTML = `
                <div class="flex-1">
                  <p class="font-medium text-gray-800">${pendingChore.name}</p>
                  <p class="text-xs text-gray-500">
                    Assigned to: ${assignedToName} • Due: ${dueDateDisplay}
                  </p>
                </div>
                <div class="flex items-center gap-4">
                  <span class="bg-gray-200 text-gray-700 text-xs px-3 py-1 rounded-full">Pending</span>
                </div>
              `;
              
              currentWeekChores.insertBefore(choreDiv, currentWeekChores.firstChild);
            }
            
            hidePopup();
          } else {
            // Success - reload chores and close popup
            hidePopup();
            await loadChoresData();
          }
        } else {
          const errorData = await response.json();
          alert(`Error creating chore: ${errorData.error || 'Unknown error'}`);
        }
      } catch (error) {
        console.error('Error creating chore:', error);
        // Check if error message indicates offline/network issue
        if (error.message && (error.message.includes('offline') || error.message.includes('network') || error.message.includes('Failed to fetch'))) {
          // Try to queue it manually as a fallback
          if (window.addToOfflineQueue) {
            try {
              await window.addToOfflineQueue('POST', '/api/chores/', choreData, { 'Content-Type': 'application/json' });
              // Add to UI with pending indicator (same as above)
              const pendingChore = {
                ...choreData,
                id: `pending-${Date.now()}`,
                name: choreName,
                assignedToName: assignedToName,
                dueDate: dueDate,
                pending: true,
              };
              const currentWeekChores = document.getElementById('current-week-chores');
              if (currentWeekChores) {
                if (currentWeekChores.innerHTML.includes('No chores found')) {
                  currentWeekChores.innerHTML = '';
                }
                const choreDiv = document.createElement('div');
                choreDiv.className = 'border rounded-lg p-3 flex justify-between items-center hover:bg-gray-50';
                choreDiv.setAttribute('data-chore-id', pendingChore.id);
                let dueDateDisplay = 'No due date';
                if (pendingChore.dueDate) {
                  try {
                    const dueDate = new Date(pendingChore.dueDate);
                    const options = { month: 'short', day: 'numeric', year: 'numeric' };
                    dueDateDisplay = dueDate.toLocaleDateString('en-US', options);
                  } catch (e) {
                    dueDateDisplay = pendingChore.dueDate;
                  }
                }
                choreDiv.innerHTML = `
                  <div class="flex-1">
                    <p class="font-medium text-gray-800">${pendingChore.name}</p>
                    <p class="text-xs text-gray-500">
                      Assigned to: ${assignedToName} • Due: ${dueDateDisplay}
                    </p>
                  </div>
                  <div class="flex items-center gap-4">
                    <span class="bg-gray-200 text-gray-700 text-xs px-3 py-1 rounded-full">Pending</span>
                  </div>
                `;
                currentWeekChores.insertBefore(choreDiv, currentWeekChores.firstChild);
              }
              hidePopup();
              return;
            } catch (queueError) {
              console.error('Failed to queue request:', queueError);
            }
          }
        }
        alert('Failed to create chore. Please try again.');
      }
    });
  }
}

// Setup reassign chores popup
async function setupReassignChoresPopup() {
  const reassignButton = document.getElementById('reassign-chores-button');
  const reassignPopup = document.getElementById('reassignChoresPopup');
  const closeReassignPopup = document.getElementById('close-reassign-popup');
  const cancelReassignPopup = document.getElementById('cancel-reassign-popup');
  const confirmReassignButton = document.getElementById('confirm-reassign-button');
  const recurringChoresList = document.getElementById('recurring-chores-list');

  let recurringChoresData = [];

  // Show popup
  async function showReassignPopup() {
    reassignPopup.classList.add('show');
    
    // Fetch recurring chores
    try {
      const response = await fetchWithAuth('/api/chores/recurring');
      if (response && response.ok) {
        const data = await response.json();
        recurringChoresData = data.data || [];
        
        // Display recurring chores
        if (recurringChoresData.length === 0) {
          recurringChoresList.innerHTML = '<p class="text-sm text-gray-500 py-4">No recurring chores found.</p>';
          confirmReassignButton.disabled = true;
        } else {
          recurringChoresList.innerHTML = recurringChoresData.map((chore, index) => `
            <div class="border rounded-lg p-2 mb-2">
              <p class="text-sm font-medium text-gray-800">${chore.name}</p>
              <p class="text-xs text-gray-500">Currently assigned to: ${chore.assignedToName || 'Unassigned'}</p>
            </div>
          `).join('');
          confirmReassignButton.disabled = false;
        }
      } else {
        recurringChoresList.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading recurring chores.</p>';
        confirmReassignButton.disabled = true;
      }
    } catch (error) {
      console.error('Error fetching recurring chores:', error);
      recurringChoresList.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading recurring chores.</p>';
      confirmReassignButton.disabled = true;
    }
  }

  // Hide popup
  function hideReassignPopup() {
    reassignPopup.classList.remove('show');
    recurringChoresList.innerHTML = '<p class="text-sm text-gray-500">Loading recurring chores...</p>';
  }

  // Event listeners
  if (reassignButton) {
    reassignButton.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      showReassignPopup();
    });
  }

  if (closeReassignPopup) {
    closeReassignPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideReassignPopup();
    });
  }

  if (cancelReassignPopup) {
    cancelReassignPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideReassignPopup();
    });
  }

  // Handle reassign confirmation
  if (confirmReassignButton) {
    confirmReassignButton.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      if (recurringChoresData.length === 0) {
        alert('No recurring chores to reassign.');
        return;
      }

      try {
        confirmReassignButton.disabled = true;
        confirmReassignButton.textContent = 'Reassigning...';
        
        const response = await fetchWithAuth('/api/chores/reassign', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (response && response.ok) {
          const result = await response.json();
          alert(`Successfully reassigned ${result.data.reassigned} recurring chores!`);
          hideReassignPopup();
          // Reload chores to show updated assignments
          await loadChoresData();
        } else {
          const errorData = await response.json();
          alert(`Error reassigning chores: ${errorData.error || 'Unknown error'}`);
          confirmReassignButton.disabled = false;
          confirmReassignButton.textContent = 'Reassign';
        }
      } catch (error) {
        console.error('Error reassigning chores:', error);
        alert('Failed to reassign chores. Please try again.');
        confirmReassignButton.disabled = false;
        confirmReassignButton.textContent = 'Reassign';
      }
    });
  }

  // Close popup when clicking outside
  document.addEventListener('click', (e) => {
    if (reassignPopup && reassignPopup.classList.contains('show')) {
      const popupContent = reassignPopup.querySelector('.popup-content');
      if (popupContent && !popupContent.contains(e.target) &&
          e.target !== reassignButton && !reassignButton.contains(e.target)) {
        hideReassignPopup();
      }
    }
  });
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadChoresData();
  await setupAddChorePopup();
  await setupReassignChoresPopup();
});

