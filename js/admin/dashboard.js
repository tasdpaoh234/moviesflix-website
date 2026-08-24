(async () => {
  function fmtBDT(n) { return `৳${Number(n || 0).toLocaleString('en-US')}`; }
  function timeAgo(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  try {
    const [{ products }, { reviews }, { orders }, { coupons }, analytics] = await Promise.all([
      adminApi('/products?all=true'),
      adminApi('/reviews?status=all'),
      adminApi('/orders'),
      adminApi('/coupons'),
      adminApi('/analytics'),
    ]);

    document.getElementById('statTotalProducts').textContent = products.length;
    document.getElementById('statActiveProducts').textContent = `${products.filter((p) => p.active).length} active`;
    document.getElementById('statViews').textContent = analytics.totals.totalViews;
    document.getElementById('statOrderClicks').textContent = analytics.totals.totalOrderClicks;
    document.getElementById('statConversion').textContent = `${analytics.totals.overallConversionRate}% conversion`;
    document.getElementById('statPendingReviews').textContent = reviews.filter((r) => r.status === 'pending').length;
    document.getElementById('statApprovedReviews').textContent = `${reviews.filter((r) => r.status === 'approved').length} approved`;

    document.getElementById('mostViewedText').textContent = analytics.mostViewed
      ? `${analytics.mostViewed.name} — ${analytics.mostViewed.views} views`
      : 'Not enough data yet.';
    document.getElementById('mostOrderedText').textContent = analytics.mostOrdered
      ? `${analytics.mostOrdered.name} — ${analytics.mostOrdered.orderClicks} order clicks`
      : 'Not enough data yet.';

    const top = analytics.products.slice(0, 6);
    const maxViews = Math.max(1, ...top.map((p) => p.views));
    document.getElementById('topProductsChart').innerHTML = top.length
      ? top.map((p) => `
        <div class="chart-bar-row">
          <div class="chart-bar-label">${escapeHtml(p.name)}</div>
          <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${(p.views / maxViews) * 100}%"></div></div>
          <div class="chart-bar-value">${p.views}</div>
        </div>`).join('')
      : '<p style="color:var(--muted-dim);font-size:13.5px;">No product views recorded yet.</p>';

    const recent = orders.slice(0, 8);
    document.getElementById('recentOrdersBody').innerHTML = recent.length
      ? recent.map((o) => `
        <tr>
          <td>${escapeHtml(o.productName)}</td>
          <td>${escapeHtml(o.validity)}</td>
          <td>${fmtBDT(o.price)}</td>
          <td><span class="pill pill-${o.status.toLowerCase()}">${o.status}</span></td>
          <td>${timeAgo(o.timestamp)}</td>
        </tr>`).join('')
      : '<tr class="empty-row"><td colspan="5">No order intents yet.</td></tr>';

    document.getElementById('couponOverviewBody').innerHTML = coupons.length
      ? coupons.slice(0, 6).map((c) => `
        <tr>
          <td>${escapeHtml(c.code)}</td>
          <td>${c.type === 'percent' ? `${c.value}%` : fmtBDT(c.value)}</td>
          <td>${c.usedCount}${c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
          <td><span class="pill pill-${c.active ? 'active' : 'inactive'}">${c.active ? 'Active' : 'Inactive'}</span></td>
        </tr>`).join('')
      : '<tr class="empty-row"><td colspan="4">No coupons created yet.</td></tr>';
  } catch (e) {
    adminToast(e.message || 'Could not load dashboard data.', 'error');
  }
})();
