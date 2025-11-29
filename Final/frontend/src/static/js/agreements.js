// Fetch and display agreements data from the database
async function loadAgreementsData() {
  try {
    // Fetch agreements from API
    const agreementsResponse = await fetchWithAuth('/api/agreements/');
    if (!agreementsResponse) {
      console.error('No response from server');
      return;
    }
    
    if (!agreementsResponse.ok) {
      const errorData = await agreementsResponse.json().catch(() => ({}));
      console.error('Agreements API error - Full details:', JSON.stringify({
        status: agreementsResponse.status,
        statusText: agreementsResponse.statusText,
        error: errorData
      }, null, 2));
      
      const errorMsg = errorData.message || errorData.sqlMessage || errorData.error || 'Failed to load agreements';
      console.error('Error message:', errorMsg);
      if (errorData.sqlMessage) {
        console.error('SQL Error:', errorData.sqlMessage);
      }
      if (errorData.code) {
        console.error('Error code:', errorData.code);
      }
      return;
    }
    
    const agreementsData = await agreementsResponse.json();
    const agreements = agreementsData.data || [];
    
    // Fetch household members for signatures
    const membersResponse = await fetchWithAuth('/api/users/household/members');
    let householdMembers = [];
    if (membersResponse && membersResponse.ok) {
      const membersData = await membersResponse.json();
      householdMembers = membersData.members || [];
    }
    
    // Calculate overview statistics
    const totalSections = agreements.length;
    let agreementCreated = 'N/A';
    let lastUpdated = 'N/A';
    let lastUpdatedBy = 'N/A';
    
    if (agreements.length > 0) {
      // Find earliest created date
      const createdDates = agreements
        .map(a => a.dateCreated ? new Date(a.dateCreated) : null)
        .filter(d => d !== null);
      if (createdDates.length > 0) {
        const earliest = new Date(Math.min(...createdDates));
        agreementCreated = earliest.toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
      }
      
      // Find most recent modification
      const modifiedDates = agreements
        .map(a => a.lastModified ? new Date(a.lastModified) : null)
        .filter(d => d !== null);
      if (modifiedDates.length > 0) {
        const latest = new Date(Math.max(...modifiedDates));
        const latestAgreement = agreements.find(a => {
          const modDate = a.lastModified ? new Date(a.lastModified) : null;
          return modDate && modDate.getTime() === latest.getTime();
        });
        lastUpdated = latest.toLocaleString('en-US', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        }).replace(',', '');
        lastUpdatedBy = latestAgreement?.lastModifiedBy || 'Unknown';
      }
    }
    
    // Update overview section
    const agreementCreatedEl = document.getElementById('agreement-created');
    const totalSectionsEl = document.getElementById('total-sections');
    const lastUpdatedEl = document.getElementById('last-updated');
    const signedCountEl = document.getElementById('agreements-signed-count');
    
    if (agreementCreatedEl) {
      agreementCreatedEl.textContent = agreementCreated;
    }
    if (totalSectionsEl) {
      totalSectionsEl.textContent = `${totalSections} section${totalSections !== 1 ? 's' : ''}`;
    }
    if (lastUpdatedEl) {
      lastUpdatedEl.textContent = lastUpdated ? `${lastUpdated} by ${lastUpdatedBy}` : 'N/A';
    }
    if (signedCountEl) {
      // Get signed users from localStorage
      const signedUsers = getSignedUsers();
      const signedCount = signedUsers.length;
      signedCountEl.textContent = `${signedCount}/${householdMembers.length} roommates`;
    }
    
    // Render agreement sections
    const agreementsSectionsDiv = document.getElementById('agreements-sections');
    if (agreementsSectionsDiv) {
      agreementsSectionsDiv.innerHTML = '';
      
      if (agreements.length === 0) {
        agreementsSectionsDiv.innerHTML = '<p class="text-sm text-gray-500 py-4">No agreement sections found. Add a section to get started.</p>';
      } else {
        agreements.forEach((agreement, index) => {
          const sectionDiv = document.createElement('div');
          sectionDiv.className = 'agreement-section-container bg-white border rounded-xl p-5 shadow-sm';
          
          // Format last modified date
          let lastModifiedText = 'N/A';
          if (agreement.lastModified) {
            const modDate = new Date(agreement.lastModified);
            lastModifiedText = modDate.toLocaleString('en-US', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit'
            }).replace(',', '');
          }
          
          sectionDiv.innerHTML = `
            <div class="agreement-section-header flex justify-between items-center mb-2">
              <h4 class="font-semibold text-gray-800">${index + 1}. ${agreement.title || 'Untitled Section'}</h4>
              <p class="agreement-section-meta text-xs text-gray-500">
                Last modified by: <span class="font-medium">${agreement.lastModifiedBy}</span> at ${lastModifiedText}
              </p>
            </div>
            <p class="text-sm text-gray-700">${agreement.description || 'No description provided.'}</p>
            <div class="agreement-buttons-container mt-3">
              <button
                class="flex items-center text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100 edit-section-btn"
                data-agreement-id="${agreement.id}"
                data-agreement-title="${(agreement.title || '').replace(/"/g, '&quot;')}"
                data-agreement-description="${(agreement.description || '').replace(/"/g, '&quot;').replace(/\n/g, '\\n')}"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  class="w-4 h-4 mr-1 text-gray-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M11 5h2M12 3v2m0 4v10m0 0h-2m2 0h2"
                  />
                </svg>
                Edit Section
              </button>
            </div>
          `;
          
          agreementsSectionsDiv.appendChild(sectionDiv);
          
          // Add event listener for edit button
          const editBtn = sectionDiv.querySelector('.edit-section-btn');
          if (editBtn) {
            editBtn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              const agreementId = editBtn.getAttribute('data-agreement-id');
              const agreementTitle = editBtn.getAttribute('data-agreement-title');
              const agreementDescription = editBtn.getAttribute('data-agreement-description');
              showEditSectionPopup({
                id: agreementId,
                title: agreementTitle,
                description: agreementDescription
              });
            });
          }
        });
      }
    }
    
    // Render signatures section
    const signaturesDiv = document.getElementById('agreements-signatures');
    if (signaturesDiv) {
      signaturesDiv.innerHTML = '';
      
      if (householdMembers.length === 0) {
        signaturesDiv.innerHTML = '<p class="text-sm text-gray-500 py-4">No household members found.</p>';
      } else {
        // Get signed users from localStorage
        const signedUsers = getSignedUsers();
        const currentUser = getUser();
        const currentUsername = currentUser ? currentUser.username : null;
        
        householdMembers.forEach((member) => {
          const memberRow = document.createElement('div');
          memberRow.className = 'flex items-center justify-between py-3';
          
          const memberName = member.firstName 
            ? `${member.firstName} ${member.lastName || ''}`.trim()
            : member.username;
          
          const isSigned = signedUsers.includes(member.username);
          const isCurrentUser = currentUsername === member.username;
          
          memberRow.innerHTML = `
            <div class="flex items-center space-x-3">
              <div class="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-700">
                ${memberName.charAt(0).toUpperCase()}
              </div>
              <span class="text-sm text-gray-800">${memberName}</span>
            </div>
            <div class="flex items-center space-x-2">
              ${isSigned 
                ? '<span class="text-sm text-green-600 font-medium">Signed</span>' 
                : '<span class="text-sm text-gray-500">Not signed</span>'
              }
              ${!isSigned && isCurrentUser 
                ? `<button 
                    class="text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100 sign-agreement-btn" 
                    data-username="${member.username}"
                  >
                    Sign Agreement
                  </button>` 
                : ''
              }
            </div>
          `;
          
          signaturesDiv.appendChild(memberRow);
          
          // Add event listener for sign button
          if (!isSigned && isCurrentUser) {
            const signBtn = memberRow.querySelector('.sign-agreement-btn');
            if (signBtn) {
              signBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                const username = signBtn.getAttribute('data-username');
                await signAgreement(username);
              });
            }
          }
        });
      }
    }
  } catch (error) {
    console.error('Error loading agreements data:', error);
    
    const agreementsSectionsDiv = document.getElementById('agreements-sections');
    if (agreementsSectionsDiv) {
      agreementsSectionsDiv.innerHTML = '<p class="text-sm text-red-500 py-4">Error loading agreements. Please refresh the page.</p>';
    }
  }
}

// Helper functions for signature tracking (using localStorage for now)
function getSignedUsers() {
  const signed = localStorage.getItem('agreement_signatures');
  return signed ? JSON.parse(signed) : [];
}

function addSignedUser(username) {
  const signed = getSignedUsers();
  if (!signed.includes(username)) {
    signed.push(username);
    localStorage.setItem('agreement_signatures', JSON.stringify(signed));
  }
}

// Sign agreement function
async function signAgreement(username) {
  try {
    addSignedUser(username);
    // Reload data to update signature count
    await loadAgreementsData();
    alert('You have successfully signed the agreement!');
  } catch (error) {
    console.error('Error signing agreement:', error);
    alert('Failed to sign agreement. Please try again.');
  }
}

// Show edit section popup
function showEditSectionPopup(agreementData) {
  const editModal = document.getElementById('edit-section-modal');
  const editSectionId = document.getElementById('edit-section-id');
  const editSectionTitle = document.getElementById('edit-section-title');
  const editSectionDescription = document.getElementById('edit-section-description');

  if (editSectionId) editSectionId.value = agreementData.id;
  if (editSectionTitle) editSectionTitle.value = agreementData.title || '';
  if (editSectionDescription) editSectionDescription.value = agreementData.description || '';

  if (editModal) {
    editModal.classList.remove('hidden');
  }
}

// Setup add section popup
async function setupAddSectionPopup() {
  const addSectionButton = document.getElementById('add-section-button');
  const addSectionModal = document.getElementById('add-section-modal');
  const closeAddSectionPopup = document.getElementById('close-add-section-popup');
  const cancelAddSectionPopup = document.getElementById('cancel-add-section-popup');
  const addSectionForm = document.getElementById('add-section-form');

  function showPopup() {
    if (addSectionModal) {
      addSectionModal.classList.remove('hidden');
    }
  }

  function hidePopup() {
    if (addSectionModal) {
      addSectionModal.classList.add('hidden');
    }
    if (addSectionForm) {
      addSectionForm.reset();
    }
  }

  if (addSectionButton) {
    addSectionButton.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      showPopup();
    });
  }

  if (closeAddSectionPopup) {
    closeAddSectionPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  if (cancelAddSectionPopup) {
    cancelAddSectionPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  // Close modal when clicking outside
  if (addSectionModal) {
    addSectionModal.addEventListener('click', (e) => {
      if (e.target === addSectionModal) {
        hidePopup();
      }
    });
  }

  // Handle form submission
  if (addSectionForm) {
    addSectionForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const title = document.getElementById('section-title').value.trim();
      const description = document.getElementById('section-description').value.trim();

      if (!title || !description) {
        alert('Please fill in all required fields (Title and Description).');
        return;
      }

      try {
        const response = await fetchWithAuth('/api/agreements/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title,
            description,
          }),
        });

        if (response && response.ok) {
          hidePopup();
          await loadAgreementsData();
        } else {
          const errorData = await response.json();
          alert(`Error creating section: ${errorData.error || 'Unknown error'}`);
        }
      } catch (error) {
        console.error('Error creating section:', error);
        alert('Failed to create section. Please try again.');
      }
    });
  }
}

// Setup edit section popup
async function setupEditSectionPopup() {
  const editSectionModal = document.getElementById('edit-section-modal');
  const closeEditSectionPopup = document.getElementById('close-edit-section-popup');
  const cancelEditSectionPopup = document.getElementById('cancel-edit-section-popup');
  const editSectionForm = document.getElementById('edit-section-form');

  function hidePopup() {
    if (editSectionModal) {
      editSectionModal.classList.add('hidden');
    }
    if (editSectionForm) {
      editSectionForm.reset();
    }
  }

  if (closeEditSectionPopup) {
    closeEditSectionPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  if (cancelEditSectionPopup) {
    cancelEditSectionPopup.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hidePopup();
    });
  }

  // Close modal when clicking outside
  if (editSectionModal) {
    editSectionModal.addEventListener('click', (e) => {
      if (e.target === editSectionModal) {
        hidePopup();
      }
    });
  }

  // Handle form submission
  if (editSectionForm) {
    editSectionForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const sectionId = document.getElementById('edit-section-id').value;
      const title = document.getElementById('edit-section-title').value.trim();
      const description = document.getElementById('edit-section-description').value.trim();

      if (!title || !description) {
        alert('Please fill in all required fields (Title and Description).');
        return;
      }

      try {
        const response = await fetchWithAuth(`/api/agreements/${sectionId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title,
            description,
          }),
        });

        if (response && response.ok) {
          hidePopup();
          await loadAgreementsData();
        } else {
          const errorData = await response.json();
          alert(`Error updating section: ${errorData.error || 'Unknown error'}`);
        }
      } catch (error) {
        console.error('Error updating section:', error);
        alert('Failed to update section. Please try again.');
      }
    });
  }
}

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadAgreementsData();
  await setupAddSectionPopup();
  await setupEditSectionPopup();
});

