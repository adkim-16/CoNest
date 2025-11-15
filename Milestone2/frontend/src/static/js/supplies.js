// Fetch and display supplies data from the database
let currentTab = 'shared'; // 'shared' or 'personal'

// Helper function to render an item
function renderItem(item) {
  const itemDiv = document.createElement('div');
  itemDiv.className = 'border rounded-lg p-4 flex justify-between items-start hover:bg-gray-50';
  
  // Format tag (lowercase for display)
  const tagText = item.tag ? item.tag.toLowerCase() : '';
  
  // Status badge
  let statusBadge = '';
  if (item.status === 'Expiring Soon') {
    statusBadge = '<span class="bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full">Expiring Soon</span>';
  } else if (item.status === 'Expired') {
    statusBadge = '<span class="bg-red-200 text-red-700 text-xs px-2 py-0.5 rounded-full">Expired</span>';
  }
  
  // Purchase and expiration info
  let purchaseInfo = '';
  if (item.purchaseDate) {
    purchaseInfo = `Purchased: ${item.purchaseDate}`;
  }
  if (item.expDate) {
    purchaseInfo += purchaseInfo ? ` • Expires: ${item.expDate}` : `Expires: ${item.expDate}`;
  }
  
  const addedByText = item.addedBy ? `Added by: ${item.addedBy}` : '';
  const infoText = [addedByText, purchaseInfo].filter(Boolean).join(' • ');
  
  itemDiv.innerHTML = `
    <div>
      <div class="flex items-center space-x-2 mb-1">
        <p class="font-medium text-gray-800">${item.title}</p>
        ${tagText ? `<span class="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded-full">${tagText}</span>` : ''}
        ${statusBadge}
      </div>
      <p class="text-xs text-gray-500">
        ${infoText || 'No additional information'}
      </p>
    </div>
    <button
      class="text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100"
      onclick="console.log('Edit item:', ${item.id})"
    >
      Edit
    </button>
  `;
  
  return itemDiv;
}

// Load summary counts
async function loadSummary() {
  try {
    const summaryResponse = await fetchWithAuth('/api/supplies/summary');
    if (summaryResponse && summaryResponse.ok) {
      const summaryData = await summaryResponse.json();
      
      const sharedItemsCount = document.getElementById('shared-items-count');
      const personalItemsCount = document.getElementById('personal-items-count');
      
      if (sharedItemsCount) {
        sharedItemsCount.textContent = summaryData.sharedItemsCount || 0;
      }
      
      if (personalItemsCount) {
        personalItemsCount.textContent = summaryData.personalItemsCount || 0;
      }
    }
  } catch (error) {
    console.error('Error loading summary:', error);
  }
}

// Load shared items
async function loadSharedItems() {
  try {
    const sharedResponse = await fetchWithAuth('/api/supplies/?shared=true');
    const itemsDiv = document.getElementById('shared-household-items');
    const heading = document.querySelector('#shared-household-items').parentElement.querySelector('h3');
    
    if (sharedResponse && sharedResponse.ok) {
      const sharedData = await sharedResponse.json();
      
      if (itemsDiv) {
        itemsDiv.innerHTML = '';
        
        if (heading) {
          heading.textContent = 'Shared Household Items';
        }
        
        if (!sharedData.data || sharedData.data.length === 0) {
          itemsDiv.innerHTML = '<p class="text-sm text-gray-500 py-4">No shared items found.</p>';
        } else {
          sharedData.data.forEach((item) => {
            itemsDiv.appendChild(renderItem(item));
          });
        }
      }
    }
  } catch (error) {
    console.error('Error loading shared items:', error);
    const itemsDiv = document.getElementById('shared-household-items');
    if (itemsDiv) {
      itemsDiv.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading shared items. Please refresh the page.</p>';
    }
  }
}

// Load personal items
async function loadPersonalItems() {
  try {
    const personalResponse = await fetchWithAuth('/api/supplies/?shared=false');
    const itemsDiv = document.getElementById('shared-household-items');
    const heading = document.querySelector('#shared-household-items').parentElement.querySelector('h3');
    
    if (personalResponse && personalResponse.ok) {
      const personalData = await personalResponse.json();
      
      if (itemsDiv) {
        itemsDiv.innerHTML = '';
        
        if (heading) {
          heading.textContent = 'Personal Household Items';
        }
        
        if (!personalData.data || personalData.data.length === 0) {
          itemsDiv.innerHTML = '<p class="text-sm text-gray-500 py-4">No personal items found.</p>';
        } else {
          personalData.data.forEach((item) => {
            itemsDiv.appendChild(renderItem(item));
          });
        }
      }
    }
  } catch (error) {
    console.error('Error loading personal items:', error);
    const itemsDiv = document.getElementById('shared-household-items');
    if (itemsDiv) {
      itemsDiv.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading personal items. Please refresh the page.</p>';
    }
  }
}

// Update tab styling
function updateTabStyling(activeTab) {
  const sharedTab = document.getElementById('shared-tab');
  const personalTab = document.getElementById('personal-tab');
  
  if (activeTab === 'shared') {
    // Shared tab is active (white bg)
    if (sharedTab) {
      sharedTab.className = 'w-1/2 py-2 bg-white rounded-full text-gray-900 border border-gray-200';
    }
    // Personal tab is inactive (grey)
    if (personalTab) {
      personalTab.className = 'w-1/2 py-2 text-gray-500 hover:text-gray-800 transition';
    }
  } else {
    // Personal tab is active (white bg)
    if (personalTab) {
      personalTab.className = 'w-1/2 py-2 bg-white rounded-full text-gray-900 border border-gray-200';
    }
    // Shared tab is inactive (grey)
    if (sharedTab) {
      sharedTab.className = 'w-1/2 py-2 text-gray-500 hover:text-gray-800 transition';
    }
  }
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  // Load summary counts
  await loadSummary();
  
  // Load shared items by default
  await loadSharedItems();
  updateTabStyling('shared');
  
  // Tab switching functionality
  const sharedTab = document.getElementById('shared-tab');
  const personalTab = document.getElementById('personal-tab');
  
  if (sharedTab) {
    sharedTab.addEventListener('click', async () => {
      currentTab = 'shared';
      updateTabStyling('shared');
      await loadSharedItems();
    });
  }
  
  if (personalTab) {
    personalTab.addEventListener('click', async () => {
      currentTab = 'personal';
      updateTabStyling('personal');
      await loadPersonalItems();
    });
  }
});

