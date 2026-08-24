(async () => {
  const API = '/.netlify/functions';

  // If already logged in, skip straight to the dashboard.
  try {
    const res = await fetch(`${API}/auth-check`, { credentials: 'include' });
    if (res.ok) { window.location.href = '/admin/dashboard.html'; return; }
  } catch (e) { /* not logged in, continue to show the form */ }

  const form = document.getElementById('loginForm');
  const errorBox = document.getElementById('loginError');
  const loginBtn = document.getElementById('loginBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.remove('show');
    loginBtn.disabled = true;
    loginBtn.textContent = 'Signing in…';

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    try {
      const res = await fetch(`${API}/auth-login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed.');
      window.location.href = '/admin/dashboard.html';
    } catch (err) {
      errorBox.textContent = err.message || 'Login failed. Please try again.';
      errorBox.classList.add('show');
      loginBtn.disabled = false;
      loginBtn.textContent = 'Log In';
    }
  });
})();
