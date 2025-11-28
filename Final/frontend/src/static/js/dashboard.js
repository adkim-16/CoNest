// Fetch and display dashboard data from the database
async function loadDashboardData() {
  try {
    // Fetch all data in parallel
    const [choresResponse, billsResponse, tasksResponse, membersResponse] = await Promise.all([
      fetchWithAuth('/api/chores/'),
      fetchWithAuth('/api/bills/'),
      fetchWithAuth('/api/tasks/'),
      fetchWithAuth('/api/users/household/members')
    ]);

    // Process chores data
    let pendingChoresCount = 0;
    let choresDueThisWeek = 0;
    const chores = [];
    
    if (choresResponse && choresResponse.ok) {
      const choresData = await choresResponse.json();
      chores.push(...(choresData.data || []));
      
      const now = new Date();
      const oneWeekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      
      chores.forEach(chore => {
        if (chore.status === 'Pending') {
          pendingChoresCount++;
          
          // Check if due this week
          if (chore.deadline) {
            const deadline = new Date(chore.deadline);
            if (deadline <= oneWeekFromNow && deadline >= now) {
              choresDueThisWeek++;
            }
          }
        }
      });
    }

    // Process bills data
    let outstandingBillsAmount = 0;
    let pendingBillsCount = 0;
    const bills = [];
    
    if (billsResponse && billsResponse.ok) {
      const billsData = await billsResponse.json();
      bills.push(...(billsData.data || []));
      
      bills.forEach(bill => {
        if (bill.status === 'Pending' || bill.status === 'Overdue') {
          pendingBillsCount++;
          outstandingBillsAmount += bill.yourShare || 0;
        }
      });
    }

    // Process tasks data
    let activeTasksCount = 0;
    let highPriorityTasksCount = 0;
    const tasks = [];
    
    if (tasksResponse && tasksResponse.ok) {
      const tasksData = await tasksResponse.json();
      tasks.push(...(tasksData.data || []));
      
      tasks.forEach(task => {
        if (task.status !== 'Completed') {
          activeTasksCount++;
          if (task.priority === 'high priority') {
            highPriorityTasksCount++;
          }
        }
      });
    }

    // Process members data
    let roommatesCount = 0;
    const members = [];
    
    if (membersResponse && membersResponse.ok) {
      const membersData = await membersResponse.json();
      members.push(...(membersData.members || []));
      roommatesCount = members.length;
    }

    // Update stats cards
    const pendingChoresCountEl = document.getElementById('pending-chores-count');
    const choresDueWeekEl = document.getElementById('chores-due-week');
    const outstandingBillsAmountEl = document.getElementById('outstanding-bills-amount');
    const pendingBillsCountEl = document.getElementById('pending-bills-count');
    const activeTasksCountEl = document.getElementById('active-tasks-count');
    const highPriorityTasksEl = document.getElementById('high-priority-tasks');
    const roommatesCountEl = document.getElementById('roommates-count');
    const roommatesStatusEl = document.getElementById('roommates-status');

    if (pendingChoresCountEl) {
      pendingChoresCountEl.textContent = pendingChoresCount;
    }
    if (choresDueWeekEl) {
      choresDueWeekEl.textContent = `${choresDueThisWeek} due this week`;
    }
    if (outstandingBillsAmountEl) {
      outstandingBillsAmountEl.textContent = `$${outstandingBillsAmount.toFixed(2)}`;
    }
    if (pendingBillsCountEl) {
      pendingBillsCountEl.textContent = `${pendingBillsCount} bills pending`;
    }
    if (activeTasksCountEl) {
      activeTasksCountEl.textContent = activeTasksCount;
    }
    if (highPriorityTasksEl) {
      highPriorityTasksEl.textContent = `${highPriorityTasksCount} high priority`;
    }
    if (roommatesCountEl) {
      roommatesCountEl.textContent = roommatesCount;
    }
    if (roommatesStatusEl) {
      const activeCount = members.filter(m => m.role === 'admin' || m.role === 'member').length;
      roommatesStatusEl.textContent = activeCount === roommatesCount ? 'All active' : `${activeCount} active`;
    }

    // Build recent activities
    const activities = [];
    
    // Add completed chores
    chores.filter(c => c.status === 'Completed').slice(0, 5).forEach(chore => {
      activities.push({
        type: 'chore',
        color: 'bg-green-500',
        text: `${chore.assignedTo || 'Someone'} completed "${chore.title}"`,
        date: chore.deadline ? new Date(chore.deadline) : new Date()
      });
    });

    // Add paid bills
    bills.filter(b => b.status === 'Paid').slice(0, 5).forEach(bill => {
      activities.push({
        type: 'bill',
        color: 'bg-blue-500',
        text: `${bill.paidBy || 'Someone'} paid ${bill.title} ($${bill.total.toFixed(2)})`,
        date: bill.deadline ? new Date(bill.deadline) : new Date()
      });
    });

    // Add completed tasks
    tasks.filter(t => t.status === 'Completed').slice(0, 5).forEach(task => {
      activities.push({
        type: 'task',
        color: 'bg-purple-500',
        text: `${task.createdBy || task.assignedTo || 'Someone'} completed task: "${task.title}"`,
        date: task.dateCreated ? new Date(task.dateCreated) : new Date()
      });
    });

    // Sort by date (most recent first) and take top 4
    activities.sort((a, b) => b.date - a.date);
    const recentActivities = activities.slice(0, 4);

    // Render recent activities
    const recentActivitiesList = document.getElementById('recent-activities-list');
    if (recentActivitiesList) {
      if (recentActivities.length === 0) {
        recentActivitiesList.innerHTML = '<li class="text-sm text-gray-500 py-4">No recent activities</li>';
      } else {
        recentActivitiesList.innerHTML = recentActivities.map(activity => {
          const timeAgo = getTimeAgo(activity.date);
          return `
            <li class="flex items-start space-x-3">
              <span class="w-3 h-3 ${activity.color} rounded-full mt-1"></span>
              <div>
                <p class="text-sm text-gray-800">${activity.text}</p>
                <p class="text-xs text-gray-500">${timeAgo}</p>
              </div>
            </li>
          `;
        }).join('');
      }
    }

    // Build roommate status
    const roommateStatusList = document.getElementById('roommate-status-list');
    if (roommateStatusList && members.length > 0) {
      const roommateStatuses = await Promise.all(members.map(async (member) => {
        // Count chores for this member
        const memberChores = chores.filter(c => c.assignedTo === member.username);
        const completedChores = memberChores.filter(c => c.status === 'Completed').length;
        const totalChores = memberChores.length;

        // Calculate what this member owes
        const memberBills = bills.filter(b => {
          const share = b.share?.find(s => s.name === member.username);
          return share && !share.paid;
        });
        const totalOwed = memberBills.reduce((sum, bill) => {
          const share = bill.share.find(s => s.name === member.username);
          return sum + (share ? share.amount - share.amountPaid : 0);
        }, 0);

        // Count tasks for this member
        const memberTasks = tasks.filter(t => t.assignedTo === member.username);
        const pendingTasks = memberTasks.filter(t => t.status === 'Pending').length;
        const inProgressTasks = memberTasks.filter(t => t.status === 'In Progress').length;
        const completedTasks = memberTasks.filter(t => t.status === 'Completed').length;

        const memberName = member.firstName 
          ? `${member.firstName} ${member.lastName || ''}`.trim()
          : member.username;

        let taskStatus = '';
        if (pendingTasks > 0) {
          taskStatus = `${pendingTasks} pending`;
        } else if (inProgressTasks > 0) {
          taskStatus = `${inProgressTasks} in progress`;
        } else if (completedTasks > 0) {
          taskStatus = `${completedTasks} completed`;
        } else {
          taskStatus = '0 tasks';
        }

        return {
          name: memberName,
          chores: `${completedChores}/${totalChores}`,
          owes: totalOwed > 0 ? `$${totalOwed.toFixed(2)}` : '$0',
          tasks: taskStatus,
          role: member.role || 'member'
        };
      }));

      roommateStatusList.innerHTML = roommateStatuses.map(status => `
        <div class="flex items-center justify-between border rounded-lg p-3">
          <div>
            <p class="font-medium">${status.name}</p>
            <p class="text-xs text-gray-500">
              Chores: ${status.chores} | Owes: ${status.owes} | Tasks: ${status.tasks}
            </p>
          </div>
          <span class="bg-gray-900 text-white text-xs px-3 py-1 rounded-full">Active</span>
        </div>
      `).join('');
    } else if (roommateStatusList) {
      roommateStatusList.innerHTML = '<p class="text-sm text-gray-500 py-4">No roommates found</p>';
    }

  } catch (error) {
    console.error('Error loading dashboard data:', error);
  }
}

// Helper function to get time ago string
function getTimeAgo(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) {
    return 'Just now';
  } else if (diffMins < 60) {
    return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  } else if (diffDays < 7) {
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  } else {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadDashboardData();
});

