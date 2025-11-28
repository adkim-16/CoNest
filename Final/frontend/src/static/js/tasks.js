// Fetch and display tasks data from the database
async function loadTasksData() {
  try {
    // Fetch tasks from API
    const tasksResponse = await fetchWithAuth('/api/tasks/');
    if (!tasksResponse) {
      console.error('No response from server');
      return;
    }
    
    if (!tasksResponse.ok) {
      // Try to get error details
      const errorData = await tasksResponse.json().catch(() => ({}));
      
      // Log full error details
      console.error('Tasks API error - Full details:', JSON.stringify({
        status: tasksResponse.status,
        statusText: tasksResponse.statusText,
        error: errorData
      }, null, 2));
      
      // Extract error message
      const errorMsg = errorData.message || errorData.sqlMessage || errorData.error || 'Failed to load tasks';
      const errorHint = errorData.hint || '';
      
      console.error('Error message:', errorMsg);
      if (errorData.sqlMessage) {
        console.error('SQL Error:', errorData.sqlMessage);
      }
      if (errorData.code) {
        console.error('Error code:', errorData.code);
      }
      
      const allTasksDiv = document.getElementById('all-tasks-list');
      if (allTasksDiv) {
        let errorHtml = `<p class="text-sm text-red-500 py-4 font-semibold">Error: ${errorMsg}</p>`;
        if (errorHint) {
          errorHtml += `<p class="text-xs text-gray-600 py-2">${errorHint}</p>`;
        }
        allTasksDiv.innerHTML = errorHtml;
      }
      return;
    }
    
    if (tasksResponse.ok) {
      const tasksData = await tasksResponse.json();
      const tasks = tasksData.data || [];
      
      // Calculate counts by status
      const pendingCount = tasks.filter(t => t.status === 'Pending').length;
      const inProgressCount = tasks.filter(t => t.status === 'In Progress').length;
      const completedCount = tasks.filter(t => t.status === 'Completed').length;
      
      // Update summary cards
      const pendingTasksElement = document.getElementById('pending-tasks-count');
      const inProgressElement = document.getElementById('in-progress-count');
      const completedElement = document.getElementById('completed-count');
      
      if (pendingTasksElement) {
        pendingTasksElement.textContent = pendingCount;
      }
      if (inProgressElement) {
        inProgressElement.textContent = inProgressCount;
      }
      if (completedElement) {
        completedElement.textContent = completedCount;
      }
      
      // Render all tasks
      const allTasksDiv = document.getElementById('all-tasks-list');
      if (allTasksDiv) {
        allTasksDiv.innerHTML = '';
        
        if (tasks.length === 0) {
          allTasksDiv.innerHTML = '<p class="text-sm text-gray-500 py-4">No tasks found.</p>';
        } else {
          tasks.forEach((task) => {
            const taskDiv = document.createElement('div');
            taskDiv.className = 'border rounded-lg p-4 flex justify-between items-start hover:bg-gray-50';
            
            // Map status to display format
            let statusClass = 'bg-gray-200 text-gray-700';
            let statusText = 'pending';
            if (task.status === 'Completed') {
              statusClass = 'bg-gray-900 text-white';
              statusText = 'completed';
            } else if (task.status === 'In Progress') {
              statusClass = 'bg-blue-100 text-blue-700';
              statusText = 'in-progress';
            }
            
            // Map priority to display format
            let priorityClass = 'bg-gray-200 text-gray-700';
            let priorityText = task.priority || 'medium priority';
            if (task.priority === 'high priority') {
              priorityClass = 'bg-red-100 text-red-600';
            } else if (task.priority === 'medium priority') {
              priorityClass = 'bg-yellow-100 text-yellow-700';
            } else if (task.priority === 'low priority') {
              priorityClass = 'bg-green-100 text-green-700';
            }
            
            // Format dates
            let dateCreated = 'N/A';
            if (task.dateCreated) {
              // Handle both Date objects and ISO strings
              const date = new Date(task.dateCreated);
              if (!isNaN(date.getTime())) {
                dateCreated = date.toISOString().split('T')[0];
              } else if (typeof task.dateCreated === 'string') {
                // If it's already a formatted string, use it
                dateCreated = task.dateCreated.split('T')[0];
              }
            }
            const deadline = task.deadline || null;
            
            // Build metadata string
            let metadata = `Assigned to: ${task.assignedTo || 'Unassigned'}`;
            if (task.createdBy) {
              metadata += ` • Created by: ${task.createdBy}`;
            }
            metadata += ` • Created: ${dateCreated}`;
            if (deadline) {
              metadata += ` • Due: ${deadline}`;
            }
            
            taskDiv.innerHTML = `
              <div>
                <div class="flex items-center space-x-2 mb-1">
                  <p class="font-medium text-gray-800">${task.title || 'Untitled Task'}</p>
                  <span class="${priorityClass} text-xs px-2 py-0.5 rounded-full">${priorityText}</span>
                  <span class="${statusClass} text-xs px-2 py-0.5 rounded-full">${statusText}</span>
                </div>
                ${task.description ? `<p class="text-sm text-gray-600">${task.description}</p>` : ''}
                <p class="text-xs text-gray-500 mt-1">${metadata}</p>
              </div>
              <div class="flex space-x-2">
                ${task.status !== 'Completed' ? `
                  <button
                    class="text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100 update-status-btn"
                    data-task-id="${task.id}"
                  >
                    Update Status
                  </button>
                ` : ''}
                <button
                  class="text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100 edit-task-btn"
                  data-task-id="${task.id}"
                >
                  Edit
                </button>
              </div>
            `;
            
            allTasksDiv.appendChild(taskDiv);
          });
        }
      }
    } else {
      // Handle error case
      const allTasksDiv = document.getElementById('all-tasks-list');
      if (allTasksDiv) {
        allTasksDiv.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading tasks. Please refresh the page.</p>';
      }
    }
  } catch (error) {
    console.error('Error loading tasks data:', error);
    
    // Set counts to 0 on error
    const pendingTasksElement = document.getElementById('pending-tasks-count');
    const inProgressElement = document.getElementById('in-progress-count');
    const completedElement = document.getElementById('completed-count');
    const allTasksDiv = document.getElementById('all-tasks-list');
    
    if (pendingTasksElement) pendingTasksElement.textContent = '0';
    if (inProgressElement) inProgressElement.textContent = '0';
    if (completedElement) completedElement.textContent = '0';
    if (allTasksDiv) {
      allTasksDiv.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading tasks. Please refresh the page.</p>';
    }
  }
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadTasksData();
});

