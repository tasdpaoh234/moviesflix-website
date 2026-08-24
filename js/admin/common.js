// Shared across every admin page: session guard, logout, sidebar toggle, helpers.
const API = '/.netlify/functions';

async function adminApi(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (res.status === 401) {
    window.location.href = '/admin/login.html';
    throw new Error('Session expired');
  }
  let data = {};
  try { data = await res.json(); } catch (e) { /* no body */ }
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

function adminToast(msg, type = '') {
  let t = document.getElementById('adminToast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'adminToast';
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.className = `toast ${type}`;
  t.textContent = msg;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 3200);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

async function guardAdminPage() {
  try {
    const res = await fetch(`${API}/auth-check`, { credentials: 'include' });
    if (!res.ok) throw new Error('unauthorized');
  } catch (e) {
    window.location.href = '/admin/login.html';
  }
}

function wireSidebar() {
  const menuBtn = document.getElementById('menuBtn');
  const sidebar = document.getElementById('sidebar');
  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
  }
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try { await fetch(`${API}/auth-logout`, { method: 'POST', credentials: 'include' }); } catch (e) {}
      window.location.href = '/admin/login.html';
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  guardAdminPage();
  wireSidebar();
});
