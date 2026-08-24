(async () => {
  function barChart(containerId, rows, key) {
    const el = document.getElementById(containerId);
    if (!rows.length) { el.innerHTML = '<p style="color:var(--muted-dim);font-size:13.5px;">No data yet.</p>'; return; }
    const max = Math.max(1, ...rows.map((r) => r[key]));
    el.innerHTML = rows.slice(0, 10).map((r) => `
      <div class="chart-bar-row">
        <div class="chart-bar-label">${escapeHtml(r.name)}</div>
        <div class="chart-bar-track"><div class="chart-bar-fill" style="width:${(r[key] / max) * 100}%"></div></div>
        <div class="chart-bar-value">${r[key]}</div>
      </div>`).join('');
  }

  try {
    const data = await adminApi('/analytics');

    document.getElementById('aTotalViews').textContent = data.totals.totalViews;
    document.getElementById('aTotalOrders').textContent = data.totals.totalOrderClicks;
    document.getElementById('aTotalWhatsapp').textContent = data.totals.totalWhatsappClicks;
    document.getElementById('aConversion').textContent = `${data.totals.overallConversionRate}%`;

    document.getElementById('aMostViewed').textContent = data.mostViewed ? `${data.mostViewed.name} — ${data.mostViewed.views} views` : 'Not enough data yet.';
    document.getElementById('aMostOrdered').textContent = data.mostOrdered ? `${data.mostOrdered.name} — ${data.mostOrdered.orderClicks} order clicks` : 'Not enough data yet.';

    barChart('viewsChart', data.products.slice().sort((a, b) => b.views - a.views), 'views');
    barChart('ordersChart', data.products.slice().sort((a, b) => b.orderClicks - a.orderClicks), 'orderClicks');

    const daily = data.daily.slice(-30).reverse();
    document.getElementById('dailyBody').innerHTML = daily.length
      ? daily.map((d) => `<tr><td>${d.date}</td><td>${d.views}</td><td>${d.orderClicks}</td><td>${d.whatsappClicks}</td></tr>`).join('')
      : '<tr class="empty-row"><td colspan="4">No daily activity recorded yet.</td></tr>';

    document.getElementById('productBreakdownBody').innerHTML = data.products.length
      ? data.products.map((p) => `<tr><td>${escapeHtml(p.name)}</td><td>${p.views}</td><td>${p.orderClicks}</td><td>${p.whatsappClicks}</td><td>${p.conversionRate}%</td></tr>`).join('')
      : '<tr class="empty-row"><td colspan="5">No product analytics recorded yet.</td></tr>';
  } catch (e) {
    adminToast(e.message, 'error');
  }
})();
