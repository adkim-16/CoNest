// Login page functionality

// Redirect if already logged in
redirectIfAuthenticated();

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const emailInput = document.getElementById('email-input');
  const passwordInput = document.getElementById('password-input');
  const emailError = document.getElementById('email-error');
  const passwordError = document.getElementById('password-error');
  const togglePassword = document.getElementById('toggle-password');

  // Clear error when user starts typing
  emailInput.addEventListener('input', () => clearError(emailInput, emailError));
  passwordInput.addEventListener('input', () => clearError(passwordInput, passwordError));

  // Toggle password visibility
  if (togglePassword) {
    togglePassword.addEventListener('click', () => {
      const type = passwordInput.type === 'password' ? 'text' : 'password';
      passwordInput.type = type;
      
      const icon = togglePassword.querySelector('img');
      if (type === 'password') {
        icon.src = '/static/img/visible.png';
      } else {
        icon.src = '/static/img/hide.png';
      }
    });
  }

  // Handle login form submission
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Clear previous errors
      clearError(emailInput, emailError);
      clearError(passwordInput, passwordError);

      const username = emailInput.value.trim();
      const password = passwordInput.value;

      if (!username || !password) {
        if (!username) showError(emailInput, emailError, 'Email or username is required');
        if (!password) showError(passwordInput, passwordError, 'Password is required');
        return;
      }

      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (response.ok) {
          // Store token and user info
          setAuthToken(data.token);
          setUser(data.user);
          
          // Redirect to dashboard
          window.location.href = '/dashboard';
        } else {
          // Show error on both fields for invalid credentials
          const errorMsg = data.error || 'Login failed';
          if (errorMsg.toLowerCase().includes('credential')) {
            showError(emailInput, emailError, 'Invalid email/username or password');
            showError(passwordInput, passwordError, 'Invalid email/username or password');
          } else {
            showError(passwordInput, passwordError, errorMsg);
          }
        }
      } catch (error) {
        console.error('Login error:', error);
        showError(passwordInput, passwordError, 'An error occurred. Please try again.');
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
