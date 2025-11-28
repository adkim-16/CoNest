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
          billsData.data.forEach((bill) => {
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
            
            const balanceAmount = balance.balance || 0;
            const balanceClass = balanceAmount >= 0 
              ? 'text-green-600' 
              : 'text-red-600';
            const balanceText = balanceAmount >= 0 
              ? `+$${balanceAmount.toFixed(2)}` 
              : `-$${Math.abs(balanceAmount).toFixed(2)}`;
            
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

// Load data when page loads and wire up Add Bill modal
document.addEventListener('DOMContentLoaded', async () => {
  await loadBillsData();

  const modal = document.getElementById('add-bill-modal');
  const openBtn = document.getElementById('add-bill-button');
  const closeBtn = document.getElementById('close-add-bill');
  const cancelBtn = document.getElementById('cancel-add-bill');
  const form = document.getElementById('add-bill-form');
  const splitMembersContainer = document.getElementById('bill-split-members');
  const totalInputField = document.getElementById('bill-total');

  // Load household members for the Split Among section
  let householdMembers = [];
  try {
    const membersResponse = await fetchWithAuth('/api/users/household/members');
    if (membersResponse && membersResponse.ok) {
      const membersData = await membersResponse.json();
      householdMembers = membersData.members || [];
    }
  } catch (err) {
    console.error('Error loading household members for bills modal:', err);
  }

  if (splitMembersContainer) {
    splitMembersContainer.innerHTML = '';
    if (!householdMembers.length) {
      splitMembersContainer.innerHTML = '<p class="text-sm text-gray-500">No roommates found in this household.</p>';
    } else {
      householdMembers.forEach((member) => {
        const wrapper = document.createElement('div');
        wrapper.className = 'flex items-center space-x-2';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'bill-split-checkbox';
        checkbox.value = member.username;
        checkbox.id = `bill-split-${member.id}`;

        const displayName = member.firstName
          ? `${member.firstName} ${member.lastName || ''}`.trim()
          : member.username;

        const label = document.createElement('label');
        label.htmlFor = checkbox.id;
        label.className = 'text-sm text-gray-800';
        label.textContent = displayName;

        wrapper.appendChild(checkbox);
        wrapper.appendChild(label);
        splitMembersContainer.appendChild(wrapper);
      });
    }
  }

  const hideModal = () => {
    if (modal) {
      modal.classList.add('hidden');
    }
  };

  const showModal = () => {
    if (modal) {
      modal.classList.remove('hidden');
    }
  };

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      showModal();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', hideModal);
  }

  if (cancelBtn) {
    cancelBtn.addEventListener('click', hideModal);
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        hideModal();
      }
    });
  }

  // Auto-format the total amount field to two decimal places on blur
  if (totalInputField) {
    totalInputField.addEventListener('blur', () => {
      const raw = totalInputField.value.trim();
      if (!raw) return;
      const num = Number(raw);
      if (!Number.isFinite(num) || num < 0) return;
      totalInputField.value = num.toFixed(2);
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const titleInput = document.getElementById('bill-title');
      const totalInput = document.getElementById('bill-total');
      const deadlineInput = document.getElementById('bill-deadline');

      const title = titleInput?.value.trim();
      const totalRaw = totalInput?.value;
      const deadline = deadlineInput?.value || null;

      // Validate money amount: non-negative, finite, max 2 decimal places
      const moneyRegex = /^\d+(\.\d{1,2})?$/;
      const totalNum = Number(totalRaw);
      if (!totalRaw || !Number.isFinite(totalNum) || totalNum < 0 || !moneyRegex.test(totalRaw)) {
        alert('Please enter a valid amount (e.g., 10, 10.5, 10.75). Up to two decimal places.');
        return;
      }

      const selectedUsernames = Array.from(
        document.querySelectorAll('.bill-split-checkbox:checked')
      ).map((cb) => cb.value);

      if (!title || selectedUsernames.length === 0) {
        alert('Please provide a bill name and select at least one roommate.');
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
            total: totalNum,
            deadline,
            split: selectedUsernames,
          }),
        });

        if (!response || !response.ok) {
          const errorText = response ? await response.text() : 'No response from server';
          console.error('Failed to create bill:', errorText);
          alert('Failed to create bill. Please check your inputs and try again.');
          return;
        }

        // Clear form and hide modal
        form.reset();
        hideModal();

        // Reload data so the new bill appears and summary updates
        await loadBillsData();
      } catch (err) {
        console.error('Error creating bill:', err);
        alert('Error creating bill. Please try again.');
      }
    });
  }
});
