async function checkAuth(expectedRole) {
  try {
    const res = await apiFetch('/api/auth/me');
    if (!res.ok) {
      window.location.href = '/login.html';
      return null;
    }
    const data = await res.json();
    if (expectedRole && data.user.role !== expectedRole) {
      window.location.href = '/login.html';
      return null;
    }
    return data.user;
  } catch (err) {
    window.location.href = '/login.html';
    return null;
  }
}

async function logout() {
  await apiFetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/login.html';
}

const toggleBtn = document.getElementById('togglePassword');
if (toggleBtn) {
  toggleBtn.addEventListener('click', () => {
    const pwd = document.getElementById('password');
    const icon = toggleBtn.querySelector('i');
    if (pwd.type === 'password') {
      pwd.type = 'text';
      icon.className = 'bi bi-eye-slash';
    } else {
      pwd.type = 'password';
      icon.className = 'bi bi-eye';
    }
  });
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('loginError');
    const btn = document.getElementById('loginBtn');
    errBox.classList.add('d-none');
    btn.disabled = true;
    btn.textContent = 'Sending OTP...';

    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: document.getElementById('email').value.trim(),
          password: document.getElementById('password').value,
          rememberMe: document.getElementById('rememberMe')?.checked || false
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Login failed');
      }

      if (data.requiresOtp) {
        window.location.href = '/verify-otp.html';
      }
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('d-none');
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });
}
