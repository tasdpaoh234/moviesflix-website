(() => {
  let currentStatus = 'pending';

  async function loadReviews() {
    const body = document.getElementById('reviewsBody');
    body.innerHTML = '<tr class="empty-row"><td colspan="7">Loading…</td></tr>';
    try {
      const { reviews } = await adminApi(`/reviews?status=${currentStatus}`);
      renderTable(reviews);
    } catch (e) {
      adminToast(e.message, 'error');
    }
  }

  function renderTable(reviews) {
    const body = document.getElementById('reviewsBody');
    if (!reviews.length) {
      body.innerHTML = '<tr class="empty-row"><td colspan="7">No reviews here.</td></tr>';
      return;
    }
    body.innerHTML = reviews.map((r) => `
      <tr>
        <td>${escapeHtml(r.name)}</td>
        <td>${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</td>
        <td style="max-width:280px;white-space:normal;">${escapeHtml(r.text)}</td>
        <td>${escapeHtml(r.product || '—')}</td>
        <td><span class="pill pill-${r.status}">${r.status}</span></td>
        <td><span class="pill pill-${r.published ? 'active' : 'inactive'}">${r.published ? 'Yes' : 'No'}</span></td>
        <td>
          <div class="row-actions">
            ${r.status !== 'approved' ? `<button class="btn btn-ghost btn-sm" data-approve="${r.id}">Approve</button>` : ''}
            ${r.status !== 'rejected' ? `<button class="btn btn-ghost btn-sm" data-reject="${r.id}">Reject</button>` : ''}
            <button class="btn btn-ghost btn-sm" data-edit="${r.id}">Edit</button>
            <button class="btn btn-ghost btn-sm" data-pub="${r.id}" data-pubval="${!r.published}">${r.published ? 'Unpublish' : 'Publish'}</button>
            <button class="btn btn-danger btn-sm" data-del="${r.id}">Delete</button>
          </div>
        </td>
      </tr>`).join('');

    body.querySelectorAll('[data-approve]').forEach((b) => b.addEventListener('click', () => updateReview(b.dataset.approve, { status: 'approved', published: true })));
    body.querySelectorAll('[data-reject]').forEach((b) => b.addEventListener('click', () => updateReview(b.dataset.reject, { status: 'rejected', published: false })));
    body.querySelectorAll('[data-pub]').forEach((b) => b.addEventListener('click', () => updateReview(b.dataset.pub, { published: b.dataset.pubval === 'true' })));
    body.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openEdit(reviews.find((r) => r.id === b.dataset.edit))));
    body.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => deleteReview(b.dataset.del)));
  }

  async function updateReview(id, patch) {
    try {
      await adminApi('/reviews', { method: 'PUT', body: JSON.stringify({ id, ...patch }) });
      adminToast('Review updated', 'success');
      loadReviews();
    } catch (e) { adminToast(e.message, 'error'); }
  }

  async function deleteReview(id) {
    if (!confirm('Delete this review permanently?')) return;
    try {
      await adminApi(`/reviews?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      adminToast('Review deleted', 'success');
      loadReviews();
    } catch (e) { adminToast(e.message, 'error'); }
  }

  function openEdit(review) {
    if (!review) return;
    document.getElementById('erId').value = review.id;
    document.getElementById('erName').value = review.name;
    document.getElementById('erRating').value = review.rating;
    document.getElementById('erText').value = review.text;
    document.getElementById('editReviewModal').classList.add('show');
  }
  document.getElementById('closeEditReview').addEventListener('click', () => document.getElementById('editReviewModal').classList.remove('show'));
  document.getElementById('editReviewModal').addEventListener('click', (e) => { if (e.target.id === 'editReviewModal') e.target.classList.remove('show'); });

  document.getElementById('editReviewForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await adminApi('/reviews', {
        method: 'PUT',
        body: JSON.stringify({
          id: document.getElementById('erId').value,
          name: document.getElementById('erName').value.trim(),
          rating: Number(document.getElementById('erRating').value),
          text: document.getElementById('erText').value.trim(),
        }),
      });
      adminToast('Review saved', 'success');
      document.getElementById('editReviewModal').classList.remove('show');
      loadReviews();
    } catch (e) { adminToast(e.message, 'error'); }
  });

  document.querySelectorAll('#reviewTabs .tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#reviewTabs .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentStatus = btn.dataset.status;
      loadReviews();
    });
  });

  loadReviews();
})();
