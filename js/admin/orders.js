(() => {
  let ALL_ORDERS = [];
  let currentStatus = 'all';
  const STATUSES = ['New', 'Contacted', 'Paid', 'Completed', 'Cancelled'];

  function fmtBDT(n) { return `৳${Number(n || 0).toLocaleString('en-US')}`; }
  function fmtDate(iso) { return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }

  async function loadOrders() {
    try {
      const { orders } = await adminApi('/orders');
      ALL_ORDERS = orders;
      render();
    } catch (e) { adminToast(e.message, 'error'); }
  }

  function render() {
    const list = currentStatus === 'all' ? ALL_ORDERS : ALL_ORDERS.filter((o) => o.status === currentStatus);
    const body = document.getElementById('ordersBody');
    if (!list.length) {
      body.innerHTML = '<tr class="empty-row"><td colspan="7">No orders in this view yet.</td></tr>';
      return;
    }
    body.innerHTML = list.map((o) => `
      <tr>
        <td>${escapeHtml(o.productName)}</td>
        <td>${escapeHtml(o.validity)}</td>
        <td>${fmtBDT(o.price)}</td>
        <td>${o.couponCode ? escapeHtml(o.couponCode) : '—'}</td>
        <td>
          <select data-status-select="${o.id}" style="padding:6px 10px;font-size:12.5px;">
            ${STATUSES.map((s) => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </td>
        <td>${fmtDate(o.timestamp)}</td>
        <td><button class="btn btn-danger btn-sm" data-del="${o.id}">Delete</button></td>
      </tr>`).join('');

    body.querySelectorAll('[data-status-select]').forEach((sel) => {
      sel.addEventListener('change', () => updateStatus(sel.dataset.statusSelect, sel.value));
    });
    body.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', () => deleteOrder(btn.dataset.del)));
  }

  async function updateStatus(id, status) {
    try {
      await adminApi('/orders', { method: 'PUT', body: JSON.stringify({ id, status }) });
      adminToast('Status updated', 'success');
      const o = ALL_ORDERS.find((x) => x.id === id);
      if (o) o.status = status;
    } catch (e) { adminToast(e.message, 'error'); loadOrders(); }
  }

  async function deleteOrder(id) {
    if (!confirm('Delete this order intent?')) return;
    try {
      await adminApi(`/orders?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      adminToast('Order deleted', 'success');
      loadOrders();
    } catch (e) { adminToast(e.message, 'error'); }
  }

  document.querySelectorAll('#statusTabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#statusTabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentStatus = btn.dataset.status;
      render();
    });
  });

  loadOrders();
})();
