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
      type="button"
      class="edit-item-btn text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100"
      data-item-id="${item.id}"
      data-item-data='${JSON.stringify(item)}'
    >
      Edit
    </button>
  `;
  
  // Add event listener for edit button
  const editButton = itemDiv.querySelector('.edit-item-btn');
  if (editButton) {
    editButton.addEventListener('click', (e) => {
      e.stopPropagation();
      const itemData = JSON.parse(editButton.getAttribute('data-item-data'));
      showEditPopup(itemData);
    });
  }
  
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

// Show edit popup with item data
function showEditPopup(item) {
  const editPopup = document.getElementById('editItemPopup');
  const editForm = document.getElementById('edit-item-form');
  const editItemId = document.getElementById('edit-item-id');
  const editItemName = document.getElementById('edit-item-name');
  const editItemType = document.getElementById('edit-item-type');
  const editCategory = document.getElementById('edit-category');
  const editExpirationDate = document.getElementById('edit-expiration-date');
  const editAddedByUsername = document.getElementById('edit-added-by-username');

  if (!editPopup || !editForm) return;

  // Store purchase date in a data attribute to preserve it
  if (editItemId) {
    editItemId.setAttribute('data-purchase-date', item.purchaseDate || '');
  }

  // Determine item type based on isShared
  const itemType = item.isShared ? 'shared' : 'personal';
  
  // Set form values
  if (editItemId) editItemId.value = item.id;
  if (editItemName) editItemName.value = item.title || '';
  if (editItemType) {
    editItemType.value = itemType;
    // Trigger change event to update category options
    editItemType.dispatchEvent(new Event('change'));
  }
  if (editCategory) {
    // Set category - use tag if available, otherwise infer from item type
    const category = item.tag || (itemType === 'personal' ? 'Personal' : 'Household');
    // Wait a bit for the category options to update, then set the value
    setTimeout(() => {
      editCategory.value = category;
    }, 10);
  }
  if (editExpirationDate) editExpirationDate.value = item.expDate || '';
  if (editAddedByUsername) {
    // Use the username from the item data
    editAddedByUsername.value = item.addedByUsername || item.addedBy || '';
  }
  
  // Show popup
  editPopup.classList.add('show');
}

// Setup edit item popup
function setupEditItemPopup() {
  const editPopup = document.getElementById('editItemPopup');
  const closeEditPopup = document.getElementById('close-edit-popup');
  const cancelEditPopup = document.getElementById('cancel-edit-popup');
  const editForm = document.getElementById('edit-item-form');
  const editItemType = document.getElementById('edit-item-type');
  const editCategory = document.getElementById('edit-category');

  // Update category options based on item type
  if (editItemType && editCategory) {
    editItemType.addEventListener('change', (e) => {
      const itemType = e.target.value;
      // Clear category
      editCategory.innerHTML = '<option value="">Select a category...</option>';
      
      if (itemType === 'personal') {
        // Personal items can only have Personal category
        editCategory.innerHTML = '<option value="Personal">Personal</option>';
        editCategory.value = 'Personal';
      } else {
        // Shared items can have Food or Household
        editCategory.innerHTML = `
          <option value="">Select a category...</option>
          <option value="Food">Food</option>
          <option value="Household">Household</option>
        `;
      }
    });
  }

  // Hide popup
  function hideEditPopup() {
    editPopup.classList.remove('show');
    editForm.reset();
  }

  // Event listeners
  if (closeEditPopup) {
    closeEditPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideEditPopup();
    });
  }

  if (cancelEditPopup) {
    cancelEditPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hideEditPopup();
    });
  }

  // Handle form submission
  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const editItemId = document.getElementById('edit-item-id');
      const itemId = editItemId.value;
      const itemName = document.getElementById('edit-item-name').value.trim();
      const itemType = document.getElementById('edit-item-type').value;
      const category = document.getElementById('edit-category').value;
      const expirationDate = document.getElementById('edit-expiration-date').value || null;
      const addedByUsername = document.getElementById('edit-added-by-username').value;
      
      // Get preserved purchase date
      const purchaseDate = editItemId.getAttribute('data-purchase-date') || null;

      if (!itemName || !category || !addedByUsername) {
        alert('Please fill in all required fields.');
        return;
      }

      // Determine tag based on item type and category
      let tag = category;
      if (itemType === 'personal') {
        tag = 'Personal';
      }

      try {
        const response = await fetchWithAuth(`/api/supplies/${itemId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: itemName,
            tag: tag,
            addedBy: addedByUsername,
            purchaseDate: purchaseDate, // Preserve existing purchase date
            expDate: expirationDate,
          }),
        });

        if (response && response.ok) {
          // Success - reload supplies and close popup
          hideEditPopup();
          await loadSummary();
          if (currentTab === 'shared') {
            await loadSharedItems();
          } else {
            await loadPersonalItems();
          }
        } else {
          const errorData = await response.json();
          alert(`Error updating item: ${errorData.error || 'Unknown error'}`);
        }
      } catch (error) {
        console.error('Error updating item:', error);
        alert('Failed to update item. Please try again.');
      }
    });
  }

  // Close popup when clicking outside
  document.addEventListener('click', (e) => {
    if (editPopup && editPopup.classList.contains('show')) {
      const popupContent = editPopup.querySelector('.popup-content');
      if (popupContent && !popupContent.contains(e.target)) {
        hideEditPopup();
      }
    }
  });
}

// Setup add item popup
async function setupAddItemPopup() {
  const addItemButton = document.getElementById('add-item-button');
  const addItemModal = document.getElementById('add-item-modal');
  const closeItemPopup = document.getElementById('close-item-popup');
  const cancelItemPopup = document.getElementById('cancel-item-popup');
  const addItemForm = document.getElementById('add-item-form');
  const addedByInput = document.getElementById('added-by');
  const itemTypeSelect = document.getElementById('item-type');
  const categorySelect = document.getElementById('category');

  // Get current user info
  let currentUser = null;
  try {
    const response = await fetchWithAuth('/api/auth/me');
    if (response && response.ok) {
      currentUser = await response.json();
      // Set default "Added By" to current user
      if (addedByInput && currentUser) {
        const userName = currentUser.firstName 
          ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim() 
          : currentUser.username;
        addedByInput.value = userName;
        addedByInput.setAttribute('data-username', currentUser.username);
      }
    }
  } catch (error) {
    console.error('Error fetching user info:', error);
  }

  // Update category options based on item type
  if (itemTypeSelect && categorySelect) {
    itemTypeSelect.addEventListener('change', (e) => {
      const itemType = e.target.value;
      // Clear category
      categorySelect.innerHTML = '<option value="">Select a category...</option>';
      
      if (itemType === 'personal') {
        // Personal items can only have Personal category
        categorySelect.innerHTML = '<option value="Personal">Personal</option>';
        categorySelect.value = 'Personal';
      } else {
        // Shared items can have Food or Household
        categorySelect.innerHTML = `
          <option value="">Select a category...</option>
          <option value="Food">Food</option>
          <option value="Household">Household</option>
        `;
      }
    });
  }

  // Show popup
  async function showPopup() {
    if (addItemModal) {
      addItemModal.classList.remove('hidden');
    }
    // Reset form
    addItemForm.reset();
    // Reset added by to current user
    if (addedByInput && currentUser) {
      const userName = currentUser.firstName 
        ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim() 
        : currentUser.username;
      addedByInput.value = userName;
      addedByInput.setAttribute('data-username', currentUser.username);
    }
    // Reset item type and category
    if (itemTypeSelect) {
      itemTypeSelect.value = 'shared';
      itemTypeSelect.dispatchEvent(new Event('change'));
    }
  }

  // Hide popup
  function hidePopup() {
    if (addItemModal) {
      addItemModal.classList.add('hidden');
    }
    if (addItemForm) {
      addItemForm.reset();
    }
  }

  // Event listeners
  if (addItemButton) {
    addItemButton.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      showPopup();
    });
  }

  if (closeItemPopup) {
    closeItemPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  if (cancelItemPopup) {
    cancelItemPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  // Handle form submission
  if (addItemForm) {
    addItemForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const itemName = document.getElementById('item-name').value.trim();
      const addedByUsername = addedByInput.getAttribute('data-username') || currentUser?.username;
      const itemType = document.getElementById('item-type').value;
      const category = document.getElementById('category').value;
      const purchaseDate = document.getElementById('purchase-date').value || null;
      const expirationDate = document.getElementById('expiration-date').value || null;

      if (!itemName || !category || !addedByUsername) {
        alert('Please fill in all required fields.');
        return;
      }

      // Determine tag based on item type and category
      // If personal item type, tag must be Personal
      // If shared item type, tag can be Food or Household
      let tag = category;
      if (itemType === 'personal') {
        tag = 'Personal';
      }

      // Create item data object
      const itemData = {
        title: itemName,
        tag: tag,
        addedBy: addedByUsername,
        purchaseDate: purchaseDate,
        expDate: expirationDate,
      };

      try {
        const response = await fetchWithAuth('/api/supplies/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(itemData),
        });

        if (response && response.ok) {
          // Check if request was queued (offline)
          if (response.status === 202 || response.queued) {
            // Request was queued - add to UI immediately with pending indicator
            const pendingItem = {
              ...itemData,
              id: `pending-${Date.now()}`, // Temporary ID
              status: 'Pending',
              pending: true,
            };
            
            // Add to appropriate list based on tab
            const itemsDiv = currentTab === 'shared' 
              ? document.getElementById('shared-household-items')
              : document.getElementById('personal-items');
            
            if (itemsDiv) {
              const itemElement = renderItem(pendingItem);
              itemsDiv.appendChild(itemElement);
            }
            
            hidePopup();
          } else {
            // Success - reload supplies and close popup
            hidePopup();
            await loadSummary();
            if (currentTab === 'shared') {
              await loadSharedItems();
            } else {
              await loadPersonalItems();
            }
          }
        } else {
          const errorData = await response.json();
          alert(`Error creating item: ${errorData.error || 'Unknown error'}`);
        }
      } catch (error) {
        console.error('Error creating item:', error);
        // Check if error message indicates offline/network issue
        if (error.message && (error.message.includes('offline') || error.message.includes('network') || error.message.includes('Failed to fetch'))) {
          // Try to queue it manually as a fallback
          if (window.addToOfflineQueue) {
            try {
              await window.addToOfflineQueue('POST', '/api/supplies/', itemData, { 'Content-Type': 'application/json' });
              // Add to UI with pending indicator
              const pendingItem = {
                ...itemData,
                id: `pending-${Date.now()}`,
                status: 'Pending',
                pending: true,
              };
              const itemsDiv = currentTab === 'shared' 
                ? document.getElementById('shared-household-items')
                : document.getElementById('personal-items');
              if (itemsDiv) {
                const itemElement = renderItem(pendingItem);
                itemsDiv.appendChild(itemElement);
              }
              hidePopup();
              return;
            } catch (queueError) {
              console.error('Failed to queue request:', queueError);
            }
          }
        }
        alert('Failed to create item. Please try again.');
      }
    });
  }

  // Close modal when clicking outside the modal content or on the backdrop
  if (addItemModal) {
    addItemModal.addEventListener('click', (e) => {
      // If clicking directly on the modal backdrop (not on the modal card)
      if (e.target === addItemModal) {
        hidePopup();
      }
    });
  }
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  // Load summary counts
  await loadSummary();
  
  // Load shared items by default
  await loadSharedItems();
  updateTabStyling('shared');
  
  // Setup add item popup
  await setupAddItemPopup();
  
  // Setup edit item popup
  setupEditItemPopup();
  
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

