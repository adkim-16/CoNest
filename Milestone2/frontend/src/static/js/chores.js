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

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadChoresData();
});

