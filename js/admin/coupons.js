(() => {
  let COUPONS = [];
  let editingId = null;

  function fmtBDT(n) { return `৳${Number(n || 0).toLocaleString('en-US')}`; }

  async function loadCoupons() {
    try {
      const { coupons } = await adminApi('/coupons');
      COUPONS = coupons;
      render();
    } catch (e) { adminToast(e.message, 'error'); }
  }

  function render() {
    const body = document.getElementById('couponsBody');
    if (!COUPONS.length) {
      body.innerHTML = '<tr class="empty-row"><td colspan="7">No coupons yet. Create one to offer a discount.</td></tr>';
      return;
    }
    body.innerHTML = COUPONS.map((c) => `
      <tr>
        <td><strong>${escapeHtml(c.code)}</strong></td>
        <td>${c.type === 'percent' ? 'Percentage' : 'Fixed'}</td>
        <td>${c.type === 'percent' ? `${c.value}%` : fmtBDT(c.value)}</td>
        <td>${c.expiry || '—'}</td>
        <td>${c.usedCount}${c.usageLimit ? ` / ${c.usageLimit}` : ' / ∞'}</td>
        <td><span class="pill pill-${c.active ? 'active' : 'inactive'}">${c.active ? 'Active' : 'Inactive'}</span></td>
        <td>
          <div class="row-actions">
            <button class="btn btn-ghost btn-sm" data-toggle="${c.id}" data-val="${!c.active}">${c.active ? 'Disable' : 'Enable'}</button>
            <button class="btn btn-ghost btn-sm" data-edit="${c.id}">Edit</button>
            <button class="btn btn-danger btn-sm" data-del="${c.id}">Delete</button>
          </div>
        </td>
      </tr>`).join('');

    body.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => updateCoupon(b.dataset.toggle, { active: b.dataset.val === 'true' })));
    body.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openModal(COUPONS.find((c) => c.id === b.dataset.edit))));
    body.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => deleteCoupon(b.dataset.del)));
  }

  async function updateCoupon(id, patch) {
    try {
      await adminApi('/coupons', { method: 'PUT', body: JSON.stringify({ id, ...patch }) });
      adminToast('Coupon updated', 'success');
      loadCoupons();
    } catch (e) { adminToast(e.message, 'error'); }
  }

  async function deleteCoupon(id) {
    if (!confirm('Delete this coupon?')) return;
    try {
      await adminApi(`/coupons?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      adminToast('Coupon deleted', 'success');
      loadCoupons();
    } catch (e) { adminToast(e.message, 'error'); }
  }

  function openModal(coupon) {
    editingId = coupon ? coupon.id : null;
    document.getElementById('couponModalTitle').textContent = coupon ? `Edit ${coupon.code}` : 'Create Coupon';
    document.getElementById('cId').value = coupon ? coupon.id : '';
    document.getElementById('cCode').value = coupon ? coupon.code : '';
    document.getElementById('cType').value = coupon ? coupon.type : 'percent';
    document.getElementById('cValue').value = coupon ? coupon.value : '';
    document.getElementById('cExpiry').value = coupon && coupon.expiry ? coupon.expiry.slice(0, 10) : '';
    document.getElementById('cUsageLimit').value = coupon && coupon.usageLimit ? coupon.usageLimit : '';
    document.getElementById('cActive').checked = coupon ? coupon.active : true;
    document.getElementById('couponModal').classList.add('show');
  }

  document.getElementById('addCouponBtn').addEventListener('click', () => openModal(null));
  document.getElementById('closeCouponModal').addEventListener('click', () => document.getElementById('couponModal').classList.remove('show'));
  document.getElementById('couponModal').addEventListener('click', (e) => { if (e.target.id === 'couponModal') e.target.classList.remove('show'); });

  document.getElementById('couponForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      code: document.getElementById('cCode').value.trim().toUpperCase(),
      type: document.getElementById('cType').value,
      value: Number(document.getElementById('cValue').value),
      expiry: document.getElementById('cExpiry').value,
      usageLimit: document.getElementById('cUsageLimit').value ? Number(document.getElementById('cUsageLimit').value) : null,
      active: document.getElementById('cActive').checked,
    };
    try {
      if (editingId) {
        await adminApi('/coupons', { method: 'PUT', body: JSON.stringify({ id: editingId, ...payload }) });
      } else {
        await adminApi('/coupons', { method: 'POST', body: JSON.stringify(payload) });
      }
      adminToast('Coupon saved', 'success');
      document.getElementById('couponModal').classList.remove('show');
      loadCoupons();
    } catch (e) { adminToast(e.message, 'error'); }
  });

  loadCoupons();
})();
