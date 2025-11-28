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

  // Clear errors when typing
  usernameInput.addEventListener('input', () => clearError(usernameInput, usernameError));
  emailInput.addEventListener('input', () => clearError(emailInput, emailError));
  passwordInput.addEventListener('input', () => clearError(passwordInput, passwordError));
  confirmPasswordInput.addEventListener('input', () => clearError(confirmPasswordInput, confirmPasswordError));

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

      const username = usernameInput.value.trim();
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      const confirmPassword = confirmPasswordInput.value;
      const firstName = firstNameInput?.value.trim() || '';
      const lastName = lastNameInput?.value.trim() || '';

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
          
          // Redirect to dashboard
          window.location.href = '/dashboard';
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
