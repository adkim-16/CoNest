// Fetch and display bills data from the database
async function loadBillsData() {
  try {
    // Fetch bills summary
    const summaryResponse = await fetchWithAuth('/api/bills/summary');
    if (summaryResponse && summaryResponse.ok) {
      const summaryData = await summaryResponse.json();
      
      const totalMonthlyBills = document.getElementById('total-monthly-bills');
      const youOwe = document.getElementById('you-owe');
      const pendingBillsCount = document.getElementById('pending-bills-count');
      
      if (totalMonthlyBills) {
        totalMonthlyBills.textContent = `$${summaryData.totalMonthlyBills.toFixed(2)}`;
      }
      
      if (youOwe) {
        youOwe.textContent = `$${summaryData.youOwe.toFixed(2)}`;
      }
      
      if (pendingBillsCount) {
        pendingBillsCount.textContent = summaryData.pendingBillsCount || 0;
      }
    }

    // Fetch current bills
    const billsResponse = await fetchWithAuth('/api/bills/');
    if (billsResponse && billsResponse.ok) {
      const billsData = await billsResponse.json();
      const currentBillsDiv = document.getElementById('current-bills');
      
      if (currentBillsDiv) {
        currentBillsDiv.innerHTML = '';
        
        if (!billsData.data || billsData.data.length === 0) {
          currentBillsDiv.innerHTML = '<p class="text-sm text-gray-500 py-4">No bills found.</p>';
        } else {
          // Filter out bills that are paid AND have a due date that has passed
          const filteredBills = billsData.data.filter((bill) => {
            // If bill is not paid, show it
            if (bill.status !== 'Paid') {
              return true;
            }
            // If bill is paid but has no due date, show it
            if (!bill.deadline) {
              return true;
            }
            // If bill is paid, check if due date has passed
            const dueDate = new Date(bill.deadline);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const dueDateOnly = new Date(dueDate);
            dueDateOnly.setHours(0, 0, 0, 0);
            // Hide if due date has passed
            return dueDateOnly >= today;
          });
          
          if (filteredBills.length === 0) {
            currentBillsDiv.innerHTML = '<p class="text-sm text-gray-500 py-4">No bills found.</p>';
          } else {
            filteredBills.forEach((bill) => {
            const billDiv = document.createElement('div');
            billDiv.className = 'bill-item-container border rounded-lg p-4 flex justify-between items-center hover:bg-gray-50';
            
            // Determine status styling
            let statusClass = 'bg-gray-200 text-gray-700';
            let statusText = bill.status || 'Pending';
            if (bill.status === 'Paid') {
              statusClass = 'bg-gray-900 text-white';
              statusText = 'paid';
            } else if (bill.status === 'Overdue') {
              statusClass = 'bg-red-100 text-red-600';
              statusText = 'overdue';
            } else {
              statusText = 'pending';
            }
            
            // Format split list
            const splitList = bill.split && bill.split.length > 0 
              ? bill.split.join(', ') 
              : 'No one';
            
            // Format due date
            const dueDate = bill.deadline || 'No due date';
            
            // Your share info
            const yourShare = bill.yourShare || 0;
            const yourPaid = bill.yourPaid || 0;
            const youArePaid = yourPaid >= yourShare && yourShare > 0;
            const paidByText = bill.paidBy 
              ? ` • Paid by: ${bill.paidBy}` 
              : '';
            const yourStatusText = youArePaid ? 'Paid' : 'Unpaid';
            
            const billContent = document.createElement('div');
            billContent.innerHTML = `
              <p class="font-medium text-gray-800 flex items-center space-x-2">
                <span>${bill.title}</span>
                <span class="${statusClass} text-xs px-2 py-0.5 rounded-full">${statusText}</span>
              </p>
              <p class="text-xs text-gray-500 mt-1">
                Total: $${bill.total.toFixed(2)} • Split between: ${splitList} • Due: ${dueDate}
              </p>
              <p class="text-xs text-gray-500">
                Your share: $${yourShare.toFixed(2)} (${yourStatusText})${paidByText}
              </p>
            `;
            
            billDiv.appendChild(billContent);
            
            // Add "Mark Paid" button if this user's share is not yet paid
            if (!youArePaid) {
              const billButtonsContainer = document.createElement('div');
              billButtonsContainer.className = 'bill-buttons-container';
              
              const markPaidBtn = document.createElement('button');
              markPaidBtn.className = 'text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100';
              markPaidBtn.textContent = 'Mark Paid';
              markPaidBtn.addEventListener('click', async () => {
                await markBillAsPaid(bill);
              });
              
              billButtonsContainer.appendChild(markPaidBtn);
              billDiv.appendChild(billButtonsContainer);
            }
            
            currentBillsDiv.appendChild(billDiv);
            });
          }
        }
      }
    }

    // Fetch roommate balances
    const balancesResponse = await fetchWithAuth('/api/bills/roommate-balances');
    if (balancesResponse && balancesResponse.ok) {
      const balancesData = await balancesResponse.json();
      const roommateBalancesDiv = document.getElementById('bills-roommates-balances');
      
      if (roommateBalancesDiv) {
        roommateBalancesDiv.innerHTML = '';
        
        if (!balancesData.balances || balancesData.balances.length === 0) {
          roommateBalancesDiv.innerHTML = '<p class="text-sm text-gray-500 py-4">No roommate balances found.</p>';
        } else {
          balancesData.balances.forEach((balance) => {
            const balanceRow = document.createElement('div');
            balanceRow.className = 'flex items-center justify-between py-3';
            
            const outstandingAmount = balance.outstanding || 0;
            // Outstanding balance is always positive (what they owe)
            const balanceText = outstandingAmount > 0 
              ? `$${outstandingAmount.toFixed(2)}` 
              : '$0.00';
            // Show in red if they owe money, green if they're paid up
            const balanceClass = outstandingAmount > 0 
              ? 'text-red-600' 
              : 'text-green-600';
            
            balanceRow.innerHTML = `
              <div class="flex items-center space-x-3">
                <div class="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-700">
                  ${balance.name.charAt(0).toUpperCase()}
                </div>
                <span class="text-sm text-gray-800">${balance.name}</span>
              </div>
              <span class="text-sm font-medium ${balanceClass}">${balanceText}</span>
            `;
            
            roommateBalancesDiv.appendChild(balanceRow);
          });
        }
      }
    }
  } catch (error) {
    console.error('Error loading bills data:', error);
    
    const totalMonthlyBills = document.getElementById('total-monthly-bills');
    const youOwe = document.getElementById('you-owe');
    const pendingBillsCount = document.getElementById('pending-bills-count');
    const currentBills = document.getElementById('current-bills');
    
    if (totalMonthlyBills) totalMonthlyBills.textContent = '$0.00';
    if (youOwe) youOwe.textContent = '$0.00';
    if (pendingBillsCount) pendingBillsCount.textContent = '0';
    if (currentBills) {
      currentBills.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading bills. Please refresh the page.</p>';
    }
  }
}

// Helper function to get full name from member object
function getFullName(member) {
  const firstName = member.firstName || member.first_name || '';
  const lastName = member.lastName || member.last_name || '';
  if (firstName && lastName) {
    return `${firstName} ${lastName}`;
  } else if (firstName) {
    return firstName;
  } else {
    return member.username;
  }
}

// Mark a bill as paid
async function markBillAsPaid(bill) {
  try {
    // Get current user's username
    const user = getUser();
    if (!user || !user.username) {
      // Try to fetch from API if not in localStorage
      const userResponse = await fetchWithAuth('/api/auth/me');
      if (!userResponse || !userResponse.ok) {
        alert('Unable to get current user information. Please try again.');
        return;
      }
      const userData = await userResponse.json();
      if (!userData.username) {
        alert('Unable to get current user information. Please try again.');
        return;
      }
      user.username = userData.username;
    }

    // Validate bill data
    if (!bill.split || !Array.isArray(bill.split) || bill.split.length === 0) {
      alert('Invalid bill data. Cannot mark as paid.');
      return;
    }

    // Send request to mark only this user's share as paid
    const response = await fetchWithAuth(`/api/bills/${bill.id}/pay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response || !response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.error || 'Failed to mark bill as paid. Please try again.';
      alert(errorMessage);
      return;
    }

    // Reload bills data to reflect the change
    await loadBillsData();
  } catch (error) {
    console.error('Error marking bill as paid:', error);
    alert('An error occurred while marking the bill as paid. Please try again.');
  }
}

// Setup add bill popup
async function setupAddBillPopup() {
  const addBillButton = document.getElementById('add-bill-button');
  const addBillModal = document.getElementById('add-bill-modal');
  const closeBillPopup = document.getElementById('close-add-bill');
  const cancelBillPopup = document.getElementById('cancel-add-bill');
  const addBillForm = document.getElementById('add-bill-form');
  const billSplitCheckboxes = document.getElementById('bill-split-members');

  let householdMembers = [];

  // Fetch household members
  async function loadHouseholdMembers() {
    try {
      const response = await fetchWithAuth('/api/users/household/members');
      if (response && response.ok) {
        const data = await response.json();
        householdMembers = data.members || [];
        
        // Populate checkboxes
        if (billSplitCheckboxes) {
          billSplitCheckboxes.innerHTML = '';
          householdMembers.forEach((member) => {
            const checkboxDiv = document.createElement('div');
            checkboxDiv.className = 'flex items-center';
            checkboxDiv.innerHTML = `
              <input
                type="checkbox"
                id="split-${member.username}"
                name="split"
                value="${member.username}"
                class="w-4 h-4 text-black border-gray-300 rounded focus:ring-black"
              />
              <label for="split-${member.username}" class="ml-2 text-sm text-gray-700">
                ${getFullName(member)}
              </label>
            `;
            billSplitCheckboxes.appendChild(checkboxDiv);
          });
        }
      }
    } catch (error) {
      console.error('Error loading household members:', error);
    }
  }

  function showPopup() {
    if (addBillModal) {
      addBillModal.classList.remove('hidden');
    }
  }

  function hidePopup() {
    if (addBillModal) {
      addBillModal.classList.add('hidden');
    }
    if (addBillForm) {
      addBillForm.reset();
      // Reset checkboxes to unchecked
      if (billSplitCheckboxes) {
        const checkboxes = billSplitCheckboxes.querySelectorAll('input[type="checkbox"]');
        checkboxes.forEach((cb) => {
          cb.checked = false;
        });
      }
    }
  }

  // Event listeners
  if (addBillButton) {
    addBillButton.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      showPopup();
    });
  }

  if (closeBillPopup) {
    closeBillPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  if (cancelBillPopup) {
    cancelBillPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  // Close modal when clicking outside the modal content or on the backdrop
  if (addBillModal) {
    addBillModal.addEventListener('click', (e) => {
      // If clicking directly on the modal backdrop (not on the modal card)
      if (e.target === addBillModal) {
        hidePopup();
      }
    });
  }

  // Handle form submission
  if (addBillForm) {
    addBillForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const title = document.getElementById('bill-title').value.trim();
      const totalInput = document.getElementById('bill-total');
      const totalValue = totalInput.value;
      const deadline = document.getElementById('bill-deadline').value;

      // Get selected usernames from checkboxes
      const splitCheckboxes = billSplitCheckboxes.querySelectorAll('input[type="checkbox"]:checked');
      const split = Array.from(splitCheckboxes).map((cb) => cb.value);

      if (!title || !totalValue || split.length === 0) {
        alert('Please fill in all required fields and select at least one person to split the bill with.');
        return;
      }

      // Round to 2 decimal places
      const total = Math.round(parseFloat(totalValue) * 100) / 100;

      // Create bill data object
      const billData = {
        title,
        total: total,
        deadline: deadline || null,
        split,
        status: 'Pending',
      };

      try {
        const response = await fetchWithAuth('/api/bills/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(billData),
        });

        if (response && response.ok) {
          // Check if request was queued (offline)
          if (response.status === 202 || response.queued) {
            // Request was queued - add to UI immediately with pending indicator
            const user = getUser();
            const currentUsername = user ? user.username : null;
            const yourShare = split.includes(currentUsername) ? (total / split.length) : 0;
            
            const pendingBill = {
              ...billData,
              id: `pending-${Date.now()}`, // Temporary ID
              pending: true,
              yourShare: yourShare,
              yourPaid: 0,
            };
            
            // Add to bills list
            const currentBillsDiv = document.getElementById('current-bills');
            if (currentBillsDiv) {
              // Remove "No bills found" message if present
              if (currentBillsDiv.innerHTML.includes('No bills found')) {
                currentBillsDiv.innerHTML = '';
              }
              
              const billDiv = document.createElement('div');
              billDiv.className = 'bill-item-container border rounded-lg p-4 flex justify-between items-center hover:bg-gray-50';
              
              const splitList = pendingBill.split && pendingBill.split.length > 0 
                ? pendingBill.split.join(', ') 
                : 'No one';
              const dueDate = pendingBill.deadline || 'No due date';
              
              const billContent = document.createElement('div');
              billContent.innerHTML = `
                <p class="font-medium text-gray-800 flex items-center space-x-2">
                  <span>${pendingBill.title}</span>
                  <span class="bg-gray-200 text-gray-700 text-xs px-2 py-0.5 rounded-full">pending</span>
                </p>
                <p class="text-xs text-gray-500 mt-1">
                  Total: $${pendingBill.total.toFixed(2)} • Split between: ${splitList} • Due: ${dueDate}
                </p>
                <p class="text-xs text-gray-500">
                  Your share: $${yourShare.toFixed(2)} (Unpaid)
                </p>
              `;
              
              billDiv.appendChild(billContent);
              currentBillsDiv.insertBefore(billDiv, currentBillsDiv.firstChild);
            }
            
            hidePopup();
          } else {
            // Success - reload bills data
            hidePopup();
            await loadBillsData();
          }
        } else {
          const errorData = await response.json();
          alert(errorData.error || 'Failed to add bill. Please try again.');
        }
      } catch (error) {
        console.error('Error adding bill:', error);
        // Check if error message indicates offline/network issue
        if (error.message && (error.message.includes('offline') || error.message.includes('network') || error.message.includes('Failed to fetch'))) {
          // Try to queue it manually as a fallback
          if (window.addToOfflineQueue) {
            try {
              await window.addToOfflineQueue('POST', '/api/bills/', billData, { 'Content-Type': 'application/json' });
              // Add to UI with pending indicator (same as above)
              const user = getUser();
              const currentUsername = user ? user.username : null;
              const yourShare = split.includes(currentUsername) ? (total / split.length) : 0;
              const pendingBill = {
                ...billData,
                id: `pending-${Date.now()}`,
                pending: true,
                yourShare: yourShare,
                yourPaid: 0,
              };
              const currentBillsDiv = document.getElementById('current-bills');
              if (currentBillsDiv) {
                if (currentBillsDiv.innerHTML.includes('No bills found')) {
                  currentBillsDiv.innerHTML = '';
                }
                const billDiv = document.createElement('div');
                billDiv.className = 'bill-item-container border rounded-lg p-4 flex justify-between items-center hover:bg-gray-50';
                const splitList = pendingBill.split && pendingBill.split.length > 0 
                  ? pendingBill.split.join(', ') 
                  : 'No one';
                const dueDate = pendingBill.deadline || 'No due date';
                const billContent = document.createElement('div');
                billContent.innerHTML = `
                  <p class="font-medium text-gray-800 flex items-center space-x-2">
                    <span>${pendingBill.title}</span>
                    <span class="bg-gray-200 text-gray-700 text-xs px-2 py-0.5 rounded-full">pending</span>
                  </p>
                  <p class="text-xs text-gray-500 mt-1">
                    Total: $${pendingBill.total.toFixed(2)} • Split between: ${splitList} • Due: ${dueDate}
                  </p>
                  <p class="text-xs text-gray-500">
                    Your share: $${yourShare.toFixed(2)} (Unpaid)
                  </p>
                `;
                billDiv.appendChild(billContent);
                currentBillsDiv.insertBefore(billDiv, currentBillsDiv.firstChild);
              }
              hidePopup();
              return;
            } catch (queueError) {
              console.error('Failed to queue request:', queueError);
            }
          }
        }
        alert('An error occurred while adding the bill. Please try again.');
      }
    });
  }

  // Format amount input to 2 decimal places on blur
  const totalInput = document.getElementById('bill-total');
  if (totalInput) {
    totalInput.addEventListener('blur', (e) => {
      const value = parseFloat(e.target.value);
      if (!isNaN(value)) {
        const rounded = Math.round(value * 100) / 100;
        e.target.value = rounded.toFixed(2);
      }
    });
  }

  // Load household members on initialization
  await loadHouseholdMembers();
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadBillsData();
  await setupAddBillPopup();
});

