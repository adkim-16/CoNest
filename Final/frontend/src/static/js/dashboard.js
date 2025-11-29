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
      // Fetch roommate balances for accurate bill calculations
      let roommateBalances = {};
      try {
        const balancesResponse = await fetchWithAuth('/api/bills/roommate-balances');
        if (balancesResponse && balancesResponse.ok) {
          const balancesData = await balancesResponse.json();
          if (balancesData.balances) {
            balancesData.balances.forEach(balance => {
              roommateBalances[balance.username] = balance.outstanding || 0;
            });
          }
        }
      } catch (error) {
        console.error('Error fetching roommate balances:', error);
      }

      const roommateStatuses = members.map((member) => {
        // Count chores for this member
        const memberChores = chores.filter(c => c.assignedTo === member.username);
        const completedChores = memberChores.filter(c => c.status === 'Completed').length;
        const pendingChores = memberChores.filter(c => c.status === 'Pending').length;
        const totalChores = memberChores.length;

        // Get outstanding balance from API or calculate from bills
        let totalOwed = roommateBalances[member.username] || 0;
        if (totalOwed === 0) {
          // Fallback calculation if API doesn't have data
          const unpaidBills = bills.filter(b => b.status !== 'Paid');
          unpaidBills.forEach(bill => {
            const share = bill.share?.find(s => s.name === member.username);
            if (share && !share.paid) {
              totalOwed += (share.amount || 0) - (share.amountPaid || 0);
            }
          });
        }

        // Count tasks for this member
        const memberTasks = tasks.filter(t => t.assignedTo === member.username);
        const pendingTasks = memberTasks.filter(t => t.status === 'Pending').length;
        const inProgressTasks = memberTasks.filter(t => t.status === 'In Progress').length;
        const completedTasks = memberTasks.filter(t => t.status === 'Completed').length;
        const totalTasks = memberTasks.length;

        const memberName = member.firstName 
          ? `${member.firstName} ${member.lastName || ''}`.trim()
          : member.username;

        // Build status strings
        let choreStatus = totalChores > 0 ? `${completedChores}/${totalChores} completed` : 'No chores';
        if (pendingChores > 0) {
          choreStatus += ` (${pendingChores} pending)`;
        }

        let taskStatus = '';
        if (totalTasks === 0) {
          taskStatus = 'No tasks';
        } else {
          const taskParts = [];
          if (pendingTasks > 0) taskParts.push(`${pendingTasks} pending`);
          if (inProgressTasks > 0) taskParts.push(`${inProgressTasks} in progress`);
          if (completedTasks > 0) taskParts.push(`${completedTasks} completed`);
          taskStatus = taskParts.join(', ') || '0 tasks';
        }

        // Determine status badge
        let statusBadge = 'Active';
        let badgeClass = 'bg-green-500 text-white';
        if (totalOwed > 0 && pendingChores > 0 && pendingTasks > 0) {
          statusBadge = 'Needs Attention';
          badgeClass = 'bg-yellow-500 text-white';
        } else if (totalOwed > 0 || pendingChores > 0 || pendingTasks > 0) {
          statusBadge = 'Active';
          badgeClass = 'bg-green-500 text-white';
        }

        return {
          name: memberName,
          chores: choreStatus,
          owes: totalOwed > 0 ? `$${totalOwed.toFixed(2)}` : 'All paid',
          tasks: taskStatus,
          role: member.role || 'member',
          statusBadge,
          badgeClass
        };
      });

      roommateStatusList.innerHTML = roommateStatuses.map(status => `
        <div class="flex items-center justify-between border rounded-lg p-3 hover:bg-gray-50">
          <div class="flex-1">
            <div class="flex items-center space-x-2 mb-1">
              <p class="font-medium text-gray-800">${status.name}</p>
              ${status.role === 'admin' ? '<span class="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded">Admin</span>' : ''}
            </div>
            <div class="text-xs text-gray-600 space-y-1">
              <p><span class="font-medium">Chores:</span> ${status.chores}</p>
              <p><span class="font-medium">Bills:</span> ${status.owes}</p>
              <p><span class="font-medium">Tasks:</span> ${status.tasks}</p>
            </div>
          </div>
          <span class="${status.badgeClass} text-xs px-3 py-1 rounded-full ml-4">${status.statusBadge}</span>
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

