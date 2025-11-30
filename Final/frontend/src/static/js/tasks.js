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
            taskDiv.className = 'task-item-container border rounded-lg p-4 flex justify-between items-start hover:bg-gray-50';
            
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
              <div class="task-buttons-container flex space-x-2">
                <button
                  class="text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100 update-status-btn"
                  data-task-id="${task.id}"
                  data-task-status="${task.status || 'Pending'}"
                >
                  Update Status
                </button>
                <button
                  class="text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100 edit-task-btn"
                  data-task-id="${task.id}"
                  data-task-title="${(task.title || '').replace(/"/g, '&quot;')}"
                  data-task-description="${(task.description || '').replace(/"/g, '&quot;')}"
                  data-task-assigned-to="${task.assignedTo || ''}"
                  data-task-priority="${task.priority || 'medium priority'}"
                  data-task-due-date="${task.deadline || ''}"
                  data-task-created-by="${task.createdBy || ''}"
                  data-task-status="${task.status || 'Pending'}"
                >
                  Edit
                </button>
              </div>
            `;
            
            allTasksDiv.appendChild(taskDiv);
            
            // Add event listeners for the buttons
            const updateStatusBtn = taskDiv.querySelector('.update-status-btn');
            const editTaskBtn = taskDiv.querySelector('.edit-task-btn');
            
            if (updateStatusBtn) {
              updateStatusBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const taskId = updateStatusBtn.getAttribute('data-task-id');
                const currentStatus = updateStatusBtn.getAttribute('data-task-status');
                showUpdateStatusPopup(taskId, currentStatus);
              });
            }
            
            if (editTaskBtn) {
              editTaskBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const taskId = editTaskBtn.getAttribute('data-task-id');
                const taskData = {
                  id: taskId,
                  title: editTaskBtn.getAttribute('data-task-title'),
                  description: editTaskBtn.getAttribute('data-task-description'),
                  assignedTo: editTaskBtn.getAttribute('data-task-assigned-to'),
                  priority: editTaskBtn.getAttribute('data-task-priority'),
                  deadline: editTaskBtn.getAttribute('data-task-due-date'),
                  createdBy: editTaskBtn.getAttribute('data-task-created-by'),
                  status: editTaskBtn.getAttribute('data-task-status'),
                };
                showEditTaskPopup(taskData);
              });
            }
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

// Show edit task popup
async function showEditTaskPopup(taskData) {
  const editModal = document.getElementById('edit-task-modal');
  const editTaskId = document.getElementById('edit-task-id');
  const editTaskTitle = document.getElementById('edit-task-title');
  const editTaskDescription = document.getElementById('edit-task-description');
  const editAssignTo = document.getElementById('edit-assign-to-task');
  const editDueDate = document.getElementById('edit-task-due-date');
  const editCreatedBy = document.getElementById('edit-task-created-by');
  
  // Store current status and priority for later use
  if (editModal) {
    editModal.setAttribute('data-current-status', taskData.status || 'Pending');
    editModal.setAttribute('data-current-priority', taskData.priority || 'medium priority');
  }

  // Populate form with task data
  if (editTaskId) editTaskId.value = taskData.id;
  if (editTaskTitle) editTaskTitle.value = taskData.title || '';
  if (editTaskDescription) editTaskDescription.value = taskData.description || '';
  if (editDueDate) {
    editDueDate.value = taskData.deadline || '';
    // Set minimum date to today
    const today = new Date().toISOString().split('T')[0];
    editDueDate.setAttribute('min', today);
  }
  if (editCreatedBy) editCreatedBy.value = taskData.createdBy || '';

  // Populate assign to dropdown
  try {
    const householdData = await getHouseholdMembers();
    const householdMembers = householdData.members || [];
    
    if (editAssignTo) {
      editAssignTo.innerHTML = '<option value="">Select a household member...</option>';
      householdMembers.forEach((member) => {
        const memberName = member.firstName 
          ? `${member.firstName} ${member.lastName || ''}`.trim() 
          : member.username;
        const option = document.createElement('option');
        option.value = member.username;
        option.textContent = memberName;
        if (member.username === taskData.assignedTo) {
          option.selected = true;
        }
        editAssignTo.appendChild(option);
      });
    }
  } catch (error) {
    console.error('Error loading household members:', error);
  }

  // Show modal
  if (editModal) {
    editModal.classList.remove('hidden');
  }
}

// Show update status popup
function showUpdateStatusPopup(taskId, currentStatus) {
  const statusModal = document.getElementById('update-status-modal');
  const statusTaskId = document.getElementById('update-status-task-id');
  const statusSelect = document.getElementById('task-status-select');

  // Set task ID
  if (statusTaskId) statusTaskId.value = taskId;
  
  // Set current status
  if (statusSelect) statusSelect.value = currentStatus || 'Pending';

  // Show modal
  if (statusModal) {
    statusModal.classList.remove('hidden');
  }
}

// Setup edit task popup
async function setupEditTaskPopup() {
  const editModal = document.getElementById('edit-task-modal');
  const closeEditPopup = document.getElementById('close-edit-task-popup');
  const cancelEditPopup = document.getElementById('cancel-edit-task-popup');
  const editTaskForm = document.getElementById('edit-task-form');

  // Hide popup
  function hidePopup() {
    if (editModal) {
      editModal.classList.add('hidden');
    }
    if (editTaskForm) {
      editTaskForm.reset();
    }
  }

  // Event listeners
  if (closeEditPopup) {
    closeEditPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  if (cancelEditPopup) {
    cancelEditPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  // Close modal when clicking outside the modal content or on the backdrop
  if (editModal) {
    editModal.addEventListener('click', (e) => {
      // If clicking directly on the modal backdrop (not on the modal card)
      if (e.target === editModal) {
        hidePopup();
      }
    });
  }

  // Handle form submission
  if (editTaskForm) {
    editTaskForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const taskId = document.getElementById('edit-task-id').value;
      const taskTitle = document.getElementById('edit-task-title').value.trim();
      const taskDescription = document.getElementById('edit-task-description').value.trim();
      const assignTo = document.getElementById('edit-assign-to-task').value;
      const dueDate = document.getElementById('edit-task-due-date').value;
      const createdBy = document.getElementById('edit-task-created-by').value;

      if (!taskTitle || !taskDescription || !assignTo) {
        alert('Please fill in all required fields (Task Title, Description, and Assign To).');
        return;
      }

      try {
        // Get current priority and status from modal data attributes
        const currentPriority = editModal ? editModal.getAttribute('data-current-priority') || 'medium priority' : 'medium priority';
        const currentStatus = editModal ? editModal.getAttribute('data-current-status') || 'Pending' : 'Pending';

        const response = await fetchWithAuth(`/api/tasks/${taskId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: taskTitle,
            description: taskDescription || null,
            assignedTo: assignTo,
            priority: currentPriority, // Preserve existing priority
            deadline: dueDate || null,
            createdBy: createdBy || null,
            status: currentStatus, // Preserve current status
          }),
        });

        if (response && response.ok) {
          // Success - reload tasks and close popup
          hidePopup();
          await loadTasksData();
        } else {
          const errorData = await response.json();
          alert(`Error updating task: ${errorData.error || 'Unknown error'}`);
        }
      } catch (error) {
        console.error('Error updating task:', error);
        alert('Failed to update task. Please try again.');
      }
    });
  }
}

// Setup update status popup
function setupUpdateStatusPopup() {
  const statusModal = document.getElementById('update-status-modal');
  const closeStatusPopup = document.getElementById('close-update-status-popup');
  const cancelStatusPopup = document.getElementById('cancel-update-status-popup');
  const updateStatusForm = document.getElementById('update-status-form');

  // Hide popup
  function hidePopup() {
    if (statusModal) {
      statusModal.classList.add('hidden');
    }
    if (updateStatusForm) {
      updateStatusForm.reset();
    }
  }

  // Event listeners
  if (closeStatusPopup) {
    closeStatusPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  if (cancelStatusPopup) {
    cancelStatusPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  // Close modal when clicking outside the modal content or on the backdrop
  if (statusModal) {
    statusModal.addEventListener('click', (e) => {
      // If clicking directly on the modal backdrop (not on the modal card)
      if (e.target === statusModal) {
        hidePopup();
      }
    });
  }

  // Handle form submission
  if (updateStatusForm) {
    updateStatusForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const taskId = document.getElementById('update-status-task-id').value;
      const newStatus = document.getElementById('task-status-select').value;

      if (!newStatus) {
        alert('Please select a status.');
        return;
      }

      try {
        // Get current task data first to preserve other fields
        const getResponse = await fetchWithAuth(`/api/tasks/`);
        if (!getResponse || !getResponse.ok) {
          throw new Error('Failed to fetch task data');
        }

        const tasksData = await getResponse.json();
        const tasks = tasksData.data || [];
        const task = tasks.find(t => String(t.id) === String(taskId));

        if (!task) {
          alert('Task not found.');
          return;
        }

        // Update task with new status, preserving other fields
        const response = await fetchWithAuth(`/api/tasks/${taskId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: task.title,
            description: task.description || null,
            assignedTo: task.assignedTo,
            priority: task.priority || 'medium priority',
            deadline: task.deadline || null,
            createdBy: task.createdBy || null,
            status: newStatus,
          }),
        });

        if (response && response.ok) {
          // Success - reload tasks and close popup
          hidePopup();
          await loadTasksData();
        } else {
          const errorData = await response.json();
          alert(`Error updating task status: ${errorData.error || 'Unknown error'}`);
        }
      } catch (error) {
        console.error('Error updating task status:', error);
        alert('Failed to update task status. Please try again.');
      }
    });
  }
}

// Setup add task popup
async function setupAddTaskPopup() {
  const addTaskButton = document.getElementById('add-task-button');
  const addTaskModal = document.getElementById('add-task-modal');
  const closeTaskPopup = document.getElementById('close-task-popup');
  const cancelTaskPopup = document.getElementById('cancel-task-popup');
  const addTaskForm = document.getElementById('add-task-form');
  const assignToSelect = document.getElementById('assign-to-task');

  let householdMembersData = [];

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
    const dueDateInput = document.getElementById('task-due-date');
    if (dueDateInput) {
      dueDateInput.setAttribute('min', today);
    }
    
    // Reset form
    addTaskForm.reset();
    
    // Set default priority to medium
    const prioritySelect = document.getElementById('task-priority');
    if (prioritySelect) {
      prioritySelect.value = 'medium';
    }
    
    // Show popup
    if (addTaskModal) {
      addTaskModal.classList.remove('hidden');
    }
  }

  // Hide popup
  function hidePopup() {
    if (addTaskModal) {
      addTaskModal.classList.add('hidden');
    }
    if (addTaskForm) {
      addTaskForm.reset();
    }
  }

  // Event listeners
  if (addTaskButton) {
    addTaskButton.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      showPopup();
    });
  }

  if (closeTaskPopup) {
    closeTaskPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  if (cancelTaskPopup) {
    cancelTaskPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  // Close modal when clicking outside the modal content or on the backdrop
  if (addTaskModal) {
    addTaskModal.addEventListener('click', (e) => {
      // If clicking directly on the modal backdrop (not on the modal card)
      if (e.target === addTaskModal) {
        hidePopup();
      }
    });
  }

  // Handle form submission
  if (addTaskForm) {
    addTaskForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const taskTitle = document.getElementById('task-title').value.trim();
      const taskDescription = document.getElementById('task-description').value.trim();
      const assignTo = document.getElementById('assign-to-task').value;
      const priority = document.getElementById('task-priority').value;
      const dueDate = document.getElementById('task-due-date').value;

      if (!taskTitle || !taskDescription || !assignTo || !priority) {
        alert('Please fill in all required fields (Task Title, Description, Assign To, and Priority).');
        return;
      }

      // Get current user for createdBy
      const user = getUser();
      const createdBy = user ? user.username : null;

      // Create task data object
      const taskData = {
        title: taskTitle,
        description: taskDescription || null,
        assignedTo: assignTo,
        priority: priority,
        deadline: dueDate || null,
        createdBy: createdBy,
        status: 'Pending',
      };

      try {
        const response = await fetchWithAuth('/api/tasks/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(taskData),
        });

        if (response && response.ok) {
          // Check if request was queued (offline)
          if (response.status === 202 || response.queued) {
            // Request was queued - add to UI immediately with pending indicator
            const pendingTask = {
              ...taskData,
              id: `pending-${Date.now()}`, // Temporary ID
              dateCreated: new Date().toISOString().split('T')[0],
              pending: true,
            };
            
            // Add to tasks list
            const allTasksDiv = document.getElementById('all-tasks-list');
            if (allTasksDiv) {
              // Remove "No tasks found" message if present
              if (allTasksDiv.innerHTML.includes('No tasks found')) {
                allTasksDiv.innerHTML = '';
              }
              
              const taskDiv = document.createElement('div');
              taskDiv.className = 'task-item-container border rounded-lg p-4 flex justify-between items-start hover:bg-gray-50';
              
              // Map priority
              let priorityClass = 'bg-gray-200 text-gray-700';
              let priorityText = pendingTask.priority || 'medium priority';
              if (pendingTask.priority === 'high priority') {
                priorityClass = 'bg-red-100 text-red-600';
              } else if (pendingTask.priority === 'medium priority') {
                priorityClass = 'bg-yellow-100 text-yellow-700';
              } else if (pendingTask.priority === 'low priority') {
                priorityClass = 'bg-green-100 text-green-700';
              }
              
              // Build metadata
              let metadata = `Assigned to: ${pendingTask.assignedTo || 'Unassigned'}`;
              if (pendingTask.createdBy) {
                metadata += ` • Created by: ${pendingTask.createdBy}`;
              }
              metadata += ` • Created: ${pendingTask.dateCreated}`;
              if (pendingTask.deadline) {
                metadata += ` • Due: ${pendingTask.deadline}`;
              }
              
              taskDiv.innerHTML = `
                <div>
                  <div class="flex items-center space-x-2 mb-1">
                    <p class="font-medium text-gray-800">${pendingTask.title || 'Untitled Task'}</p>
                    <span class="${priorityClass} text-xs px-2 py-0.5 rounded-full">${priorityText}</span>
                  </div>
                  ${pendingTask.description ? `<p class="text-sm text-gray-600">${pendingTask.description}</p>` : ''}
                  <p class="text-xs text-gray-500 mt-1">${metadata}</p>
                </div>
                <div class="task-buttons-container flex space-x-2">
                </div>
              `;
              
              allTasksDiv.insertBefore(taskDiv, allTasksDiv.firstChild);
              
              // Update counts
              const pendingTasksElement = document.getElementById('pending-tasks-count');
              if (pendingTasksElement) {
                const currentCount = parseInt(pendingTasksElement.textContent) || 0;
                pendingTasksElement.textContent = currentCount + 1;
              }
            }
            
            hidePopup();
          } else {
            // Success - reload tasks and close popup
            hidePopup();
            await loadTasksData();
          }
        } else {
          const errorData = await response.json();
          alert(`Error creating task: ${errorData.error || 'Unknown error'}`);
        }
      } catch (error) {
        console.error('Error creating task:', error);
        // Check if error message indicates offline/network issue
        if (error.message && (error.message.includes('offline') || error.message.includes('network') || error.message.includes('Failed to fetch'))) {
          // Try to queue it manually as a fallback
          if (window.addToOfflineQueue) {
            try {
              await window.addToOfflineQueue('POST', '/api/tasks/', taskData, { 'Content-Type': 'application/json' });
              // Add to UI with pending indicator (same as above)
              const pendingTask = {
                ...taskData,
                id: `pending-${Date.now()}`,
                dateCreated: new Date().toISOString().split('T')[0],
                pending: true,
              };
              const allTasksDiv = document.getElementById('all-tasks-list');
              if (allTasksDiv) {
                if (allTasksDiv.innerHTML.includes('No tasks found')) {
                  allTasksDiv.innerHTML = '';
                }
                const taskDiv = document.createElement('div');
                taskDiv.className = 'task-item-container border rounded-lg p-4 flex justify-between items-start hover:bg-gray-50';
                let priorityClass = 'bg-gray-200 text-gray-700';
                let priorityText = pendingTask.priority || 'medium priority';
                if (pendingTask.priority === 'high priority') {
                  priorityClass = 'bg-red-100 text-red-600';
                } else if (pendingTask.priority === 'medium priority') {
                  priorityClass = 'bg-yellow-100 text-yellow-700';
                } else if (pendingTask.priority === 'low priority') {
                  priorityClass = 'bg-green-100 text-green-700';
                }
                let metadata = `Assigned to: ${pendingTask.assignedTo || 'Unassigned'}`;
                if (pendingTask.createdBy) {
                  metadata += ` • Created by: ${pendingTask.createdBy}`;
                }
                metadata += ` • Created: ${pendingTask.dateCreated}`;
                if (pendingTask.deadline) {
                  metadata += ` • Due: ${pendingTask.deadline}`;
                }
                taskDiv.innerHTML = `
                  <div>
                    <div class="flex items-center space-x-2 mb-1">
                      <p class="font-medium text-gray-800">${pendingTask.title || 'Untitled Task'}</p>
                      <span class="${priorityClass} text-xs px-2 py-0.5 rounded-full">${priorityText}</span>
                      <span class="bg-gray-200 text-gray-700 text-xs px-2 py-0.5 rounded-full">pending</span>
                    </div>
                    ${pendingTask.description ? `<p class="text-sm text-gray-600">${pendingTask.description}</p>` : ''}
                    <p class="text-xs text-gray-500 mt-1">${metadata}</p>
                  </div>
                  <div class="task-buttons-container flex space-x-2">
                  </div>
                `;
                allTasksDiv.insertBefore(taskDiv, allTasksDiv.firstChild);
                const pendingTasksElement = document.getElementById('pending-tasks-count');
                if (pendingTasksElement) {
                  const currentCount = parseInt(pendingTasksElement.textContent) || 0;
                  pendingTasksElement.textContent = currentCount + 1;
                }
              }
              hidePopup();
              return;
            } catch (queueError) {
              console.error('Failed to queue request:', queueError);
            }
          }
        }
        alert('Failed to create task. Please try again.');
      }
    });
  }
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadTasksData();
  await setupAddTaskPopup();
  await setupEditTaskPopup();
  setupUpdateStatusPopup();
});

