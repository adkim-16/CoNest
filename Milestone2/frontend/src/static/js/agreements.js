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
      // For now, show all members as potential signers
      // TODO: Implement actual signature tracking
      const signedCount = 0; // Placeholder - would need signature table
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
          sectionDiv.className = 'bg-white border rounded-xl p-5 shadow-sm';
          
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
            <div class="flex justify-between items-center mb-2">
              <h4 class="font-semibold text-gray-800">${index + 1}. ${agreement.title || 'Untitled Section'}</h4>
              <p class="text-xs text-gray-500">
                Last modified by: <span class="font-medium">${agreement.lastModifiedBy}</span> at ${lastModifiedText}
              </p>
            </div>
            <p class="text-sm text-gray-700">${agreement.description || 'No description provided.'}</p>
            <button
              class="mt-3 flex items-center text-sm border border-gray-300 rounded-md py-1 px-3 hover:bg-gray-100 edit-section-btn"
              data-agreement-id="${agreement.id}"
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
          `;
          
          agreementsSectionsDiv.appendChild(sectionDiv);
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
        householdMembers.forEach((member) => {
          const memberRow = document.createElement('div');
          memberRow.className = 'flex items-center justify-between py-3';
          
          const memberName = member.firstName 
            ? `${member.firstName} ${member.lastName || ''}`.trim()
            : member.username;
          
          memberRow.innerHTML = `
            <div class="flex items-center space-x-3">
              <div class="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-700">
                ${memberName.charAt(0).toUpperCase()}
              </div>
              <span class="text-sm text-gray-800">${memberName}</span>
            </div>
            <span class="text-sm text-gray-500">Not signed</span>
          `;
          
          signaturesDiv.appendChild(memberRow);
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

// Load data when page loads
document.addEventListener('DOMContentLoaded', async () => {
  await loadAgreementsData();
});

