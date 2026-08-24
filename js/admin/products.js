(() => {
  let PRODUCTS = [];
  let editingId = null;
  let validityRows = [];

  function fmtBDT(n) { return `৳${Number(n || 0).toLocaleString('en-US')}`; }
  function uid() { return `val_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`; }

  async function loadProducts() {
    try {
      const { products } = await adminApi('/products?all=true');
      PRODUCTS = products;
      renderTable();
    } catch (e) {
      adminToast(e.message, 'error');
    }
  }

  function renderTable() {
    const body = document.getElementById('productsBody');
    if (!PRODUCTS.length) {
      body.innerHTML = '<tr class="empty-row"><td colspan="9">No products yet. Click "+ Add Product" to create one.</td></tr>';
      return;
    }
    body.innerHTML = PRODUCTS.slice().sort((a, b) => a.order - b.order).map((p) => {
      const minPrice = Math.min(...(p.validities.length ? p.validities.map((v) => v.price) : [0]));
      return `
      <tr>
        <td><img class="thumb" src="${escapeHtml(p.image)}" onerror="this.style.visibility='hidden'"></td>
        <td><strong>${escapeHtml(p.name)}</strong>${p.badge ? `<div style="font-size:11px;color:var(--gold);">${escapeHtml(p.badge)}</div>` : ''}</td>
        <td>${escapeHtml(p.category)}</td>
        <td>${p.validities.length ? fmtBDT(minPrice) : '—'}</td>
        <td>${p.validities.length}</td>
        <td>${p.popular ? '<span class="pill pill-active">Popular</span> ' : ''}${p.featured ? '<span class="pill pill-contacted">Featured</span>' : ''}</td>
        <td><span class="pill pill-${p.active ? 'active' : 'inactive'}">${p.active ? 'Active' : 'Inactive'}</span></td>
        <td>${p.order}</td>
        <td>
          <div class="row-actions">
            <button class="btn btn-ghost btn-sm" data-edit="${p.id}">Edit</button>
            <button class="btn btn-ghost btn-sm" data-dup="${p.id}">Duplicate</button>
            <button class="btn btn-danger btn-sm" data-del="${p.id}">Delete</button>
          </div>
        </td>
      </tr>`;
    }).join('');

    body.querySelectorAll('[data-edit]').forEach((btn) => btn.addEventListener('click', () => openModal(btn.dataset.edit)));
    body.querySelectorAll('[data-dup]').forEach((btn) => btn.addEventListener('click', () => duplicateProduct(btn.dataset.dup)));
    body.querySelectorAll('[data-del]').forEach((btn) => btn.addEventListener('click', () => deleteProduct(btn.dataset.del)));
  }

  async function duplicateProduct(id) {
    try {
      await adminApi('/products', { method: 'PUT', body: JSON.stringify({ id, duplicate: true }) });
      adminToast('Product duplicated', 'success');
      loadProducts();
    } catch (e) { adminToast(e.message, 'error'); }
  }

  async function deleteProduct(id) {
    if (!confirm('Delete this product? This cannot be undone.')) return;
    try {
      await adminApi(`/products?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      adminToast('Product deleted', 'success');
      loadProducts();
    } catch (e) { adminToast(e.message, 'error'); }
  }

  function renderValidityEditor() {
    const wrap = document.getElementById('validityEditor');
    wrap.innerHTML = validityRows.map((v, i) => `
      <div class="validity-row" data-i="${i}">
        <input type="text" placeholder="Label (e.g. 1 Month)" value="${escapeHtml(v.label)}" data-field="label">
        <input type="number" placeholder="Months" min="1" max="12" value="${v.months}" data-field="months">
        <input type="number" placeholder="Price" min="0" value="${v.price}" data-field="price">
        <label class="switch"><input type="checkbox" data-field="active" ${v.active ? 'checked' : ''}><span class="track"></span></label>
        <button type="button" class="btn btn-danger btn-icon" data-remove>✕</button>
      </div>`).join('') || '<p style="color:var(--muted-dim);font-size:13px;">No validity options yet — add at least one.</p>';

    wrap.querySelectorAll('.validity-row').forEach((row) => {
      const i = Number(row.dataset.i);
      row.querySelectorAll('[data-field]').forEach((input) => {
        input.addEventListener('input', () => {
          const field = input.dataset.field;
          validityRows[i][field] = field === 'active' ? input.checked : (field === 'months' || field === 'price' ? Number(input.value) : input.value);
          if (field === 'months' && !row.querySelector('[data-field="label"]').dataset.touched) {
            validityRows[i].label = `${input.value} Month${Number(input.value) > 1 ? 's' : ''}`;
            row.querySelector('[data-field="label"]').value = validityRows[i].label;
          }
        });
      });
      row.querySelector('[data-field="label"]').addEventListener('input', (e) => { e.target.dataset.touched = 'true'; });
      row.querySelector('[data-remove]').addEventListener('click', () => {
        validityRows.splice(i, 1);
        renderValidityEditor();
      });
    });
  }

  document.getElementById('addValidityBtn').addEventListener('click', () => {
    validityRows.push({ id: uid(), label: '1 Month', months: 1, price: 0, active: true });
    renderValidityEditor();
  });

  function openModal(id) {
    editingId = id || null;
    const product = id ? PRODUCTS.find((p) => p.id === id) : null;
    document.getElementById('productModalTitle').textContent = product ? `Edit ${product.name}` : 'Add Product';
    document.getElementById('pId').value = product ? product.id : '';
    document.getElementById('pName').value = product ? product.name : '';
    document.getElementById('pCategory').value = product ? product.category : '';
    document.getElementById('pImage').value = product ? product.image : '';
    document.getElementById('pDescription').value = product ? product.description : '';
    document.getElementById('pDetails').value = product ? product.details : '';
    document.getElementById('pBadge').value = product ? product.badge : '';
    document.getElementById('pOrder').value = product ? product.order : (PRODUCTS.length + 1);
    document.getElementById('pPopular').checked = product ? !!product.popular : false;
    document.getElementById('pFeatured').checked = product ? !!product.featured : false;
    document.getElementById('pActive').checked = product ? product.active !== false : true;
    validityRows = product ? JSON.parse(JSON.stringify(product.validities)) : [{ id: uid(), label: '1 Month', months: 1, price: 0, active: true }];
    renderValidityEditor();
    document.getElementById('productModal').classList.add('show');
  }

  document.getElementById('addProductBtn').addEventListener('click', () => openModal(null));
  document.getElementById('closeProductModal').addEventListener('click', () => document.getElementById('productModal').classList.remove('show'));
  document.getElementById('productModal').addEventListener('click', (e) => { if (e.target.id === 'productModal') e.target.classList.remove('show'); });

  document.getElementById('productForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById('saveProductBtn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';

    const payload = {
      name: document.getElementById('pName').value.trim(),
      category: document.getElementById('pCategory').value.trim(),
      image: document.getElementById('pImage').value.trim(),
      description: document.getElementById('pDescription').value.trim(),
      details: document.getElementById('pDetails').value.trim(),
      badge: document.getElementById('pBadge').value.trim(),
      order: Number(document.getElementById('pOrder').value) || 1,
      popular: document.getElementById('pPopular').checked,
      featured: document.getElementById('pFeatured').checked,
      active: document.getElementById('pActive').checked,
      validities: validityRows,
    };

    try {
      if (editingId) {
        await adminApi('/products', { method: 'PUT', body: JSON.stringify({ id: editingId, ...payload }) });
        adminToast('Product updated', 'success');
      } else {
        await adminApi('/products', { method: 'POST', body: JSON.stringify(payload) });
        adminToast('Product created', 'success');
      }
      document.getElementById('productModal').classList.remove('show');
      loadProducts();
    } catch (e) {
      adminToast(e.message, 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Product';
    }
  });

  loadProducts();
})();
