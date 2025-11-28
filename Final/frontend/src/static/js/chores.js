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
            
            const assignedToName = chore.assignedToName || 'Unassigned';
            const dueDate = chore.dueDate || 'No due date';
            const status = chore.status || 'Pending';
            
            // Determine status styling
            const statusClass = status === 'Completed' 
              ? 'bg-black text-white' 
              : status === 'Overdue'
              ? 'bg-red-200 text-red-700'
              : 'bg-gray-200 text-gray-700';
            
            choreDiv.innerHTML = `
              <div>
                <p class="font-medium text-gray-800">${chore.name}</p>
                <p class="text-xs text-gray-500">
                  Assigned to: ${assignedToName} • Due: ${dueDate}
                </p>
              </div>
              <span class="${statusClass} text-xs px-3 py-1 rounded-full">${status}</span>
            `;
            
            currentWeekChores.appendChild(choreDiv);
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
  const addChorePopup = document.getElementById('addChorePopup');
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
    addChorePopup.classList.add('show');
  }

  // Hide popup
  function hidePopup() {
    addChorePopup.classList.remove('show');
    addChoreForm.reset();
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

  // Close popup when clicking outside the popup content
  document.addEventListener('click', (e) => {
    if (addChorePopup && addChorePopup.classList.contains('show')) {
      const popupContent = addChorePopup.querySelector('.popup-content');
      // Close if clicking outside the popup content area
      // but not if clicking the button that opens it or any form elements
      if (popupContent && !popupContent.contains(e.target) &&
          e.target !== addChoreButton && !addChoreButton.contains(e.target) &&
          !addChoreForm.contains(e.target)) {
        hidePopup();
      }
    }
  });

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

      try {
        const response = await fetchWithAuth('/api/chores/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: choreName,
            assignedTo: assignTo,
            deadline: dueDate,
            status: 'Pending',
            recurring: isRecurring,
          }),
        });

        if (response && response.ok) {
          // Success - reload chores and close popup
          const responseData = await response.json();
          console.log('Chore created successfully:', responseData);
          hidePopup();
          await loadChoresData();
          // Optional: Show success message
          // You can replace this with a toast notification if you have one
          console.log(`Chore "${choreName}" has been added successfully!`);
        } else {
          const errorData = await response.json();
          alert(`Error creating chore: ${errorData.error || 'Unknown error'}`);
        }
      } catch (error) {
        console.error('Error creating chore:', error);
        alert('Failed to create chore. Please try again.');
      }
    });
  }
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadChoresData();
  await setupAddChorePopup();
});

