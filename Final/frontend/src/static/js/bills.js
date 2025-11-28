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
            billDiv.className = 'border rounded-lg p-4 flex justify-between items-center hover:bg-gray-50';
            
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
            const paidByText = bill.paidBy 
              ? ` • Paid by: ${bill.paidBy}` 
              : '';
            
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
                Your share: $${yourShare.toFixed(2)}${paidByText}
              </p>
            `;
            
            billDiv.appendChild(billContent);
            
            // Add "Mark Paid" button if not paid
            if (bill.status !== 'Paid') {
              const markPaidBtn = document.createElement('button');
              markPaidBtn.className = 'text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100';
              markPaidBtn.textContent = 'Mark Paid';
              markPaidBtn.addEventListener('click', () => {
                // TODO: Implement mark as paid functionality
                console.log('Mark paid for bill:', bill.id);
              });
              billDiv.appendChild(markPaidBtn);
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

// Setup add bill popup
async function setupAddBillPopup() {
  const addBillButton = document.getElementById('add-bill-button');
  const addBillPopup = document.getElementById('addBillPopup');
  const closeBillPopup = document.getElementById('close-bill-popup');
  const cancelBillPopup = document.getElementById('cancel-bill-popup');
  const addBillForm = document.getElementById('add-bill-form');
  const billSplitCheckboxes = document.getElementById('bill-split-checkboxes');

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
                checked
              />
              <label for="split-${member.username}" class="ml-2 text-sm text-gray-700">
                ${member.first_name || member.username}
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
    if (addBillPopup) {
      addBillPopup.classList.add('show');
    }
  }

  function hidePopup() {
    if (addBillPopup) {
      addBillPopup.classList.remove('show');
    }
    if (addBillForm) {
      addBillForm.reset();
      // Reset checkboxes to checked
      if (billSplitCheckboxes) {
        const checkboxes = billSplitCheckboxes.querySelectorAll('input[type="checkbox"]');
        checkboxes.forEach((cb) => {
          cb.checked = true;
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

  // Close popup when clicking outside the popup content
  document.addEventListener('click', (e) => {
    if (addBillPopup && addBillPopup.classList.contains('show')) {
      const popupContent = addBillPopup.querySelector('.popup-content');
      if (popupContent && !popupContent.contains(e.target) &&
          e.target !== addBillButton && !addBillButton.contains(e.target) &&
          !addBillForm.contains(e.target)) {
        hidePopup();
      }
    }
  });

  // Handle form submission
  if (addBillForm) {
    addBillForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const title = document.getElementById('bill-title').value.trim();
      const total = document.getElementById('bill-total').value;
      const deadline = document.getElementById('bill-deadline').value;

      // Get selected usernames from checkboxes
      const splitCheckboxes = billSplitCheckboxes.querySelectorAll('input[type="checkbox"]:checked');
      const split = Array.from(splitCheckboxes).map((cb) => cb.value);

      if (!title || !total || split.length === 0) {
        alert('Please fill in all required fields and select at least one person to split the bill with.');
        return;
      }

      try {
        const response = await fetchWithAuth('/api/bills/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title,
            total: parseFloat(total),
            deadline: deadline || null,
            split,
            status: 'Pending',
          }),
        });

        if (response && response.ok) {
          hidePopup();
          // Reload bills data
          await loadBillsData();
        } else {
          const errorData = await response.json();
          alert(errorData.error || 'Failed to add bill. Please try again.');
        }
      } catch (error) {
        console.error('Error adding bill:', error);
        alert('An error occurred while adding the bill. Please try again.');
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

