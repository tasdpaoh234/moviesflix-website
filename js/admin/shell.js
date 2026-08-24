// Renders the sidebar + topbar shared by every admin page.
// Each admin HTML file sets <body data-page="products"> and a <title>, then
// includes an empty <aside id="sidebar"></aside> and <header id="topbar"></header>.
(() => {
  const NAV = [
    { key: 'dashboard', label: 'Dashboard', href: '/admin/dashboard.html', icon: 'M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6V11h-6v9zm0-16v5h6V4h-6z' },
    { key: 'products', label: 'Products', href: '/admin/products.html', icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' },
    { key: 'reviews', label: 'Reviews', href: '/admin/reviews.html', icon: 'M12 17.3l-6.2 3.3 1.2-6.9L2 8.9l6.9-1L12 1.5l3.1 6.4 6.9 1-5 4.8 1.2 6.9z' },
    { key: 'orders', label: 'Orders', href: '/admin/orders.html', icon: 'M3 7h18l-1.5 12.5a2 2 0 01-2 1.5H6.5a2 2 0 01-2-1.5L3 7zm5 0V5a4 4 0 018 0v2' },
    { key: 'coupons', label: 'Coupons', href: '/admin/coupons.html', icon: 'M4 7a2 2 0 012-2h12a2 2 0 012 2v3a2 2 0 000 4v3a2 2 0 01-2 2H6a2 2 0 01-2-2v-3a2 2 0 000-4V7z' },
    { key: 'analytics', label: 'Analytics', href: '/admin/analytics.html', icon: 'M4 19h16M7 15v3m5-8v8m5-13v13' },
    { key: 'settings', label: 'Settings', href: '/admin/settings.html', icon: 'M10.3 3.2a2 2 0 013.4 0l.4.7a2 2 0 002.1 1l.8-.2a2 2 0 012.4 1.7l.1.9a2 2 0 001.2 1.6l.7.4a2 2 0 010 3.4l-.7.4a2 2 0 00-1.2 1.6l-.1.9a2 2 0 01-2.4 1.7l-.8-.2a2 2 0 00-2.1 1l-.4.7a2 2 0 01-3.4 0l-.4-.7a2 2 0 00-2.1-1l-.8.2a2 2 0 01-2.4-1.7l-.1-.9a2 2 0 00-1.2-1.6l-.7-.4a2 2 0 010-3.4l.7-.4a2 2 0 001.2-1.6l.1-.9a2 2 0 012.4-1.7l.8.2a2 2 0 002.1-1z M12 15a3 3 0 100-6 3 3 0 000 6z' },
  ];

  const page = document.body.dataset.page || '';
  const sidebar = document.getElementById('sidebar');
  const topbar = document.getElementById('topbar');
  const pageTitle = document.body.dataset.title || 'Dashboard';

  if (sidebar) {
    sidebar.innerHTML = `
      <div class="sidebar-logo"><img src="/assets/logo.svg" alt="Movies Flix"><span>Admin</span></div>
      ${NAV.map((n) => `
        <a href="${n.href}" class="side-link ${n.key === page ? 'active' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${n.icon}"/></svg>
          ${n.label}
        </a>`).join('')}
      <div class="sidebar-bottom">
        <a href="/" target="_blank" class="side-link">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 3h7v7M21 3l-9 9M5 5h5v2H7v10h10v-3h2v5H5z"/></svg>
          View Website
        </a>
        <a href="#" id="logoutBtn" class="side-link" style="color:var(--danger);">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>
          Log Out
        </a>
      </div>`;
  }

  if (topbar) {
    topbar.innerHTML = `
      <div class="topbar-left">
        <button class="menu-btn" id="menuBtn">☰</button>
        <h1 id="pageTitle">${pageTitle}</h1>
      </div>`;
  }
})();
