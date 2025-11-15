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

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadBillsData();
});

