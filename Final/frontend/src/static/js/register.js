// Register page functionality

// Redirect if already logged in
redirectIfAuthenticated();

document.addEventListener('DOMContentLoaded', () => {
  const registerForm = document.getElementById('register-form');
  const usernameInput = document.getElementById('username-input');
  const emailInput = document.getElementById('email-input');
  const passwordInput = document.getElementById('password-input');
  const confirmPasswordInput = document.getElementById('confirm-password-input');
  const firstNameInput = document.getElementById('firstname-input');
  const lastNameInput = document.getElementById('lastname-input');
  const usernameError = document.getElementById('username-error');
  const emailError = document.getElementById('email-error');
  const passwordError = document.getElementById('password-error');
  const confirmPasswordError = document.getElementById('confirm-password-error');
  const togglePassword = document.querySelectorAll('.toggle-password');
  
  // Household selection elements
  const createHouseholdRadio = document.getElementById('create-household');
  const joinHouseholdRadio = document.getElementById('join-household');
  const createHouseholdFields = document.getElementById('create-household-fields');
  const joinHouseholdFields = document.getElementById('join-household-fields');
  const householdNameInput = document.getElementById('household-name-input');
  const inviteCodeInput = document.getElementById('invite-code-input');
  const householdNameError = document.getElementById('household-name-error');
  const inviteCodeError = document.getElementById('invite-code-error');

  // Handle household option selection
  if (createHouseholdRadio && joinHouseholdRadio) {
    createHouseholdRadio.addEventListener('change', () => {
      if (createHouseholdRadio.checked) {
        createHouseholdFields.classList.remove('hidden');
        joinHouseholdFields.classList.add('hidden');
        if (inviteCodeInput) inviteCodeInput.value = '';
        clearError(inviteCodeInput, inviteCodeError);
      }
    });

    joinHouseholdRadio.addEventListener('change', () => {
      if (joinHouseholdRadio.checked) {
        joinHouseholdFields.classList.remove('hidden');
        createHouseholdFields.classList.add('hidden');
        if (householdNameInput) householdNameInput.value = '';
        clearError(householdNameInput, householdNameError);
      }
    });
  }

  // Clear errors when typing
  usernameInput.addEventListener('input', () => clearError(usernameInput, usernameError));
  emailInput.addEventListener('input', () => clearError(emailInput, emailError));
  passwordInput.addEventListener('input', () => clearError(passwordInput, passwordError));
  confirmPasswordInput.addEventListener('input', () => clearError(confirmPasswordInput, confirmPasswordError));
  if (householdNameInput) {
    householdNameInput.addEventListener('input', () => clearError(householdNameInput, householdNameError));
  }
  if (inviteCodeInput) {
    inviteCodeInput.addEventListener('input', () => clearError(inviteCodeInput, inviteCodeError));
  }

  // Toggle password visibility
  togglePassword.forEach(button => {
    button.addEventListener('click', () => {
      const input = button.previousElementSibling;
      const type = input.type === 'password' ? 'text' : 'password';
      input.type = type;
      
      const icon = button.querySelector('img');
      if (type === 'password') {
        icon.src = '/static/img/visible.png';
      } else {
        icon.src = '/static/img/hide.png';
      }
    });
  });

  // Handle register form submission
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Clear all errors
      clearError(usernameInput, usernameError);
      clearError(emailInput, emailError);
      clearError(passwordInput, passwordError);
      clearError(confirmPasswordInput, confirmPasswordError);
      if (householdNameInput) clearError(householdNameInput, householdNameError);
      if (inviteCodeInput) clearError(inviteCodeInput, inviteCodeError);

      const username = usernameInput.value.trim();
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      const confirmPassword = confirmPasswordInput.value;
      const firstName = firstNameInput?.value.trim() || '';
      const lastName = lastNameInput?.value.trim() || '';
      
      // Get household option
      const householdOption = document.querySelector('input[name="household-option"]:checked')?.value || 'create';
      const householdName = householdNameInput?.value.trim() || '';
      const inviteCode = inviteCodeInput?.value.trim() || '';

      let hasError = false;

      // Validation
      if (!username) {
        showError(usernameInput, usernameError, 'Username is required');
        hasError = true;
      }

      if (!email) {
        showError(emailInput, emailError, 'Email is required');
        hasError = true;
      } else {
        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          showError(emailInput, emailError, 'Please enter a valid email address');
          hasError = true;
        }
      }

      if (!password) {
        showError(passwordInput, passwordError, 'Password is required');
        hasError = true;
      } else if (password.length < 6) {
        showError(passwordInput, passwordError, 'Password must be at least 6 characters');
        hasError = true;
      }

      if (password !== confirmPassword) {
        showError(confirmPasswordInput, confirmPasswordError, 'Passwords do not match');
        hasError = true;
      }

      // Validate household selection
      if (householdOption === 'create') {
        if (!householdName) {
          if (householdNameInput) {
            showError(householdNameInput, householdNameError, 'Household name is required');
          }
          hasError = true;
        }
      } else if (householdOption === 'join') {
        if (!inviteCode) {
          if (inviteCodeInput) {
            showError(inviteCodeInput, inviteCodeError, 'Invite code is required');
          }
          hasError = true;
        }
      }

      if (hasError) return;

      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            username,
            email,
            password,
            firstName,
            lastName,
          }),
        });

        const data = await response.json();

        if (response.ok) {
          // Store token and user info
          setAuthToken(data.token);
          setUser(data.user);
          
          // Handle household creation or joining
          try {
            if (householdOption === 'create') {
              // Create new household
              const householdResponse = await fetchWithAuth('/api/users/household/create', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  name: householdName,
                }),
              });

              if (householdResponse && householdResponse.ok) {
                const householdData = await householdResponse.json();
                console.log('Household created:', householdData);
                // Redirect to dashboard
                window.location.href = '/dashboard';
              } else {
                const householdError = await householdResponse.json().catch(() => ({ error: 'Failed to create household' }));
                if (householdNameInput && householdNameError) {
                  showError(householdNameInput, householdNameError, householdError.error || 'Failed to create household');
                } else {
                  alert(householdError.error || 'Failed to create household');
                }
                return;
              }
            } else if (householdOption === 'join') {
              // Join existing household
              const joinResponse = await fetchWithAuth('/api/users/household/join', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  inviteCode: inviteCode,
                }),
              });

              if (joinResponse && joinResponse.ok) {
                const joinData = await joinResponse.json();
                console.log('Joined household:', joinData);
                // Redirect to dashboard
                window.location.href = '/dashboard';
              } else {
                const joinError = await joinResponse.json().catch(() => ({ error: 'Invalid invite code' }));
                if (inviteCodeInput && inviteCodeError) {
                  showError(inviteCodeInput, inviteCodeError, joinError.error || 'Invalid invite code');
                } else {
                  alert(joinError.error || 'Invalid invite code');
                }
                return;
              }
            } else {
              // No household selected, just redirect
              window.location.href = '/dashboard';
            }
          } catch (householdError) {
            console.error('Household setup error:', householdError);
            const errorInput = householdOption === 'create' ? householdNameInput : inviteCodeInput;
            const errorElement = householdOption === 'create' ? householdNameError : inviteCodeError;
            if (errorInput && errorElement) {
              showError(errorInput, errorElement, 'Failed to set up household. Please try again.');
            } else {
              alert('Failed to set up household. Please try again.');
            }
          }
        } else {
          // Handle server errors
          const errorMsg = data.error || 'Registration failed';
          if (errorMsg.toLowerCase().includes('username') && errorMsg.toLowerCase().includes('email')) {
            showError(usernameInput, usernameError, 'Username or email already exists');
            showError(emailInput, emailError, 'Username or email already exists');
          } else if (errorMsg.toLowerCase().includes('username')) {
            showError(usernameInput, usernameError, errorMsg);
          } else if (errorMsg.toLowerCase().includes('email')) {
            showError(emailInput, emailError, errorMsg);
          } else {
            showError(emailInput, emailError, errorMsg);
          }
        }
      } catch (error) {
        console.error('Registration error:', error);
        showError(emailInput, emailError, 'An error occurred. Please try again.');
      }
    });
  }

  function showError(input, errorElement, message) {
    input.classList.remove('border-gray-300', 'focus:ring-black');
    input.classList.add('border-red-500', 'focus:ring-red-500');
    errorElement.textContent = message;
    errorElement.classList.remove('hidden');
  }

  function clearError(input, errorElement) {
    input.classList.remove('border-red-500', 'focus:ring-red-500');
    input.classList.add('border-gray-300', 'focus:ring-black');
    errorElement.classList.add('hidden');
  }
});
