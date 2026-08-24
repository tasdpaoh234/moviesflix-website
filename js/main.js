(() => {
  const API = '/.netlify/functions';
  let SETTINGS = null;
  let PRODUCTS = [];
  let ACTIVE_FILTER = 'all';
  let SEARCH_TERM = '';
  let SELECTED_PRODUCT = null;
  let SELECTED_VALIDITY = null;
  let APPLIED_COUPON = null;
  const viewedProducts = new Set();

  // ---------- helpers ----------
  function $(sel, root = document) { return root.querySelector(sel); }
  function $all(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }
  function esc(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }
  function fmtBDT(n) { return `৳${Number(n).toLocaleString('en-US')}`; }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 3200);
  }

  function toWhatsAppNumber(raw) {
    if (!raw) return '';
    let digits = String(raw).replace(/[^\d]/g, '');
    // Bangladeshi local numbers start with 0 (e.g. 01606291078) → country code 880
    if (digits.startsWith('0')) digits = '880' + digits.slice(1);
    if (!digits.startsWith('880') && digits.length === 10) digits = '880' + digits;
    return digits;
  }

  async function api(path, opts = {}) {
    const res = await fetch(`${API}${path}`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      ...opts,
    });
    let data = {};
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
  }

  function track(eventType, product, extra = {}) {
    const payload = {
      event: eventType,
      productId: product ? product.id : 'site',
      productName: product ? product.name : 'Site',
      ...extra,
    };
    fetch(`${API}/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});

    // Meta Pixel mirroring
    if (window.fbq) {
      if (eventType === 'view') window.fbq('track', 'ViewContent', { content_name: product?.name });
      if (eventType === 'order_click') window.fbq('trackCustom', 'OrderNowClick', { content_name: product?.name });
      if (eventType === 'whatsapp_click') window.fbq('track', 'Lead', { content_name: product?.name });
    }
  }

  // ---------- Meta Pixel ----------
  function initMetaPixel(settings) {
    if (!settings.metaPixelEnabled || !settings.metaPixelId) return;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', settings.metaPixelId);
    window.fbq('track', 'PageView');
  }

  // ---------- Settings ----------
  async function loadSettings() {
    try {
      const { settings } = await api('/settings');
      SETTINGS = settings;
      applySettings(settings);
      initMetaPixel(settings);
    } catch (e) {
      console.warn('Could not load settings', e);
    }
  }

  function applySettings(s) {
    document.title = `${s.siteName || 'Movies Flix'} — Premium Digital Products`;
    $all('#brandLogo, #footerLogo').forEach((img) => { if (s.logo) img.src = s.logo; });
    if (s.favicon) { const link = document.querySelector('link[rel="icon"]'); if (link) link.href = s.favicon; }
    if (s.heroTitle) $('#heroTitle').innerHTML = `${esc(s.heroTitle).split(' ').slice(0, -1).join(' ')} <span class="grad">${esc(s.heroTitle).split(' ').slice(-1)}</span>`;
    if (s.heroSubtitle) $('#heroSubtitle').textContent = s.heroSubtitle;
    if (s.siteDescription) $('#footerDesc').textContent = s.siteDescription;

    const waNumber = toWhatsAppNumber(s.whatsapp);
    const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent('Hello Movies Flix, I have a question about your products.')}`;
    ['contactWhatsapp', 'contactWhatsapp2', 'footerWhatsapp'].forEach((id) => {
      const el = $(`#${id}`);
      if (el) el.href = waLink;
    });
    $all('#contactWhatsapp, #contactWhatsapp2, #footerWhatsapp').forEach((el) => {
      el.addEventListener('click', () => track('whatsapp_click', null));
    });

    if (s.facebook) {
      $('#contactFacebook').href = s.facebook;
      $('#footerFacebook').href = s.facebook;
    }

    renderCountdown(s.countdown);
  }

  function renderCountdown(cd) {
    const bar = $('#countdownBar');
    if (!cd || !cd.enabled || !cd.endDate) { bar.style.display = 'none'; return; }
    const end = new Date(cd.endDate).getTime();
    if (isNaN(end)) { bar.style.display = 'none'; return; }

    function tick() {
      const now = Date.now();
      const diff = end - now;
      if (diff <= 0) {
        bar.innerHTML = `<span class="cd-title">${esc(cd.message || 'This offer has ended.')}</span>`;
        clearInterval(bar._interval);
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const sec = Math.floor((diff % 60000) / 1000);
      bar.innerHTML = `
        <span class="cd-title">🔥 ${esc(cd.title || 'Special Offer Ends In')}</span>
        <div class="cd-units">
          <div class="cd-unit"><b>${d}</b><small>Days</small></div>
          <div class="cd-unit"><b>${h}</b><small>Hrs</small></div>
          <div class="cd-unit"><b>${m}</b><small>Min</small></div>
          <div class="cd-unit"><b>${sec}</b><small>Sec</small></div>
        </div>`;
    }
    bar.style.display = 'flex';
    tick();
    bar._interval = setInterval(tick, 1000);
  }

  // ---------- Products ----------
  async function loadProducts() {
    try {
      const { products } = await api('/products');
      PRODUCTS = products || [];
      renderProducts();
      observeProductViews();
    } catch (e) {
      $('#productsGrid').innerHTML = `<p class="empty-state">Could not load products right now. Please refresh the page.</p>`;
    }
  }

  function minPrice(product) {
    const active = (product.validities || []).filter((v) => v.active);
    if (!active.length) return null;
    return Math.min(...active.map((v) => v.price));
  }

  function matchesFilter(p) {
    if (ACTIVE_FILTER === 'popular') return !!p.popular;
    if (ACTIVE_FILTER === 'featured') return !!p.featured;
    return true;
  }
  function matchesSearch(p) {
    if (!SEARCH_TERM) return true;
    const term = SEARCH_TERM.toLowerCase();
    return p.name.toLowerCase().includes(term) || (p.category || '').toLowerCase().includes(term) || (p.description || '').toLowerCase().includes(term);
  }

  function renderProducts() {
    const grid = $('#productsGrid');
    const list = PRODUCTS.filter((p) => matchesFilter(p) && matchesSearch(p));
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state">No products match your search. Try a different keyword or filter.</div>`;
      return;
    }
    grid.innerHTML = list.map((p) => {
      const min = minPrice(p);
      const validityCount = (p.validities || []).filter((v) => v.active).length;
      return `
      <div class="product-card glass" data-id="${esc(p.id)}">
        <div class="product-top">
          <div class="product-icon"><img src="${esc(p.image)}" alt="${esc(p.name)} icon" loading="lazy" onerror="this.style.visibility='hidden'"></div>
          <div class="product-badges">
            ${p.popular ? '<span class="badge badge-popular">Popular</span>' : ''}
            ${p.featured ? '<span class="badge badge-featured">Featured</span>' : ''}
            ${p.badge ? `<span class="badge badge-custom">${esc(p.badge)}</span>` : ''}
          </div>
        </div>
        <div>
          <p class="product-cat">${esc(p.category)}</p>
          <h3 class="product-name">${esc(p.name)}</h3>
        </div>
        <p class="product-desc">${esc(p.description)}</p>
        <div>
          <div class="product-price-row">
            <span class="from">Starting at</span>
            <span class="price">${min !== null ? fmtBDT(min) : '—'}</span>
            <span class="unit">${min !== null ? '' : ''}</span>
          </div>
          <p class="product-validities">${validityCount} validity option${validityCount === 1 ? '' : 's'} available</p>
        </div>
        <button class="order-btn" data-order="${esc(p.id)}">
          <svg viewBox="0 0 24 24" fill="none"><path d="M20.5 3.5A11 11 0 003.9 17.6L2.5 21.5l4-1.4A11 11 0 1020.5 3.5z" stroke="currentColor" stroke-width="1.8"/></svg>
          Order Now
        </button>
      </div>`;
    }).join('');

    $all('[data-order]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const product = PRODUCTS.find((p) => p.id === btn.dataset.order);
        if (product) openOrderModal(product);
      });
    });
    observeProductViews();
  }

  function observeProductViews() {
    if (!('IntersectionObserver' in window)) return;
    const cards = $all('.product-card');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.dataset.id;
          if (!viewedProducts.has(id)) {
            viewedProducts.add(id);
            const product = PRODUCTS.find((p) => p.id === id);
            if (product) track('view', product);
          }
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    cards.forEach((c) => io.observe(c));
  }

  // Search & filters
  $('#searchInput').addEventListener('input', (e) => {
    SEARCH_TERM = e.target.value.trim();
    renderProducts();
  });
  $all('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      $all('.chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      ACTIVE_FILTER = chip.dataset.filter;
      renderProducts();
    });
  });

  // ---------- Order Modal ----------
  function openOrderModal(product) {
    SELECTED_PRODUCT = product;
    SELECTED_VALIDITY = null;
    APPLIED_COUPON = null;
    track('order_click', product);

    $('#orderModalTitle').textContent = `Order ${product.name}`;
    const activeValidities = (product.validities || []).filter((v) => v.active);
    $('#validityOptions').innerHTML = activeValidities.map((v, i) => `
      <label class="validity-option">
        <span style="display:flex;align-items:center;gap:10px;">
          <input type="radio" name="validity" value="${esc(v.id)}" ${i === 0 ? 'checked' : ''}>
          ${esc(v.label)}
        </span>
        <span class="v-price">${fmtBDT(v.price)}</span>
      </label>
    `).join('') || '<p style="color:var(--muted);font-size:14px;">No validity options are currently available for this product.</p>';

    if (activeValidities.length) {
      SELECTED_VALIDITY = activeValidities[0];
      track('validity_select', product, { validity: activeValidities[0].label });
    }

    $('#couponInput').value = '';
    $('#couponMsg').textContent = '';
    updatePriceSummary();

    $all('input[name="validity"]').forEach((input) => {
      input.addEventListener('change', () => {
        SELECTED_VALIDITY = activeValidities.find((v) => v.id === input.value);
        APPLIED_COUPON = null;
        $('#couponMsg').textContent = '';
        if (SELECTED_VALIDITY) track('validity_select', product, { validity: SELECTED_VALIDITY.label });
        updatePriceSummary();
      });
    });

    $('#confirmOrderBtn').disabled = !SELECTED_VALIDITY;
    $('#orderModal').classList.add('show');
  }

  function updatePriceSummary() {
    const strike = $('#strikePrice');
    const finalEl = $('#finalPrice');
    if (!SELECTED_VALIDITY) { finalEl.textContent = '৳0'; strike.style.display = 'none'; return; }
    if (APPLIED_COUPON && APPLIED_COUPON.valid) {
      strike.style.display = 'inline';
      strike.textContent = fmtBDT(SELECTED_VALIDITY.price);
      finalEl.textContent = fmtBDT(APPLIED_COUPON.finalPrice);
    } else {
      strike.style.display = 'none';
      finalEl.textContent = fmtBDT(SELECTED_VALIDITY.price);
    }
  }

  $('#closeOrderModal').addEventListener('click', () => $('#orderModal').classList.remove('show'));
  $('#orderModal').addEventListener('click', (e) => { if (e.target.id === 'orderModal') $('#orderModal').classList.remove('show'); });

  $('#applyCouponBtn').addEventListener('click', async () => {
    const code = $('#couponInput').value.trim();
    if (!code || !SELECTED_VALIDITY) return;
    try {
      const result = await api('/validate-coupon', {
        method: 'POST',
        body: JSON.stringify({ code, price: SELECTED_VALIDITY.price }),
      });
      if (result.valid) {
        APPLIED_COUPON = result;
        $('#couponMsg').style.color = '#6EE7A8';
        $('#couponMsg').textContent = `Coupon applied — you saved ${fmtBDT(result.discount)}.`;
      } else {
        APPLIED_COUPON = null;
        $('#couponMsg').style.color = '#FF7A97';
        $('#couponMsg').textContent = result.error || 'Invalid coupon.';
      }
      updatePriceSummary();
    } catch (e) {
      $('#couponMsg').style.color = '#FF7A97';
      $('#couponMsg').textContent = 'Could not validate coupon right now.';
    }
  });

  $('#confirmOrderBtn').addEventListener('click', async () => {
    if (!SELECTED_PRODUCT || !SELECTED_VALIDITY || !SETTINGS) return;
    const price = APPLIED_COUPON && APPLIED_COUPON.valid ? APPLIED_COUPON.finalPrice : SELECTED_VALIDITY.price;

    track('whatsapp_click', SELECTED_PRODUCT, { validity: SELECTED_VALIDITY.label });

    api('/orders', {
      method: 'POST',
      body: JSON.stringify({
        productId: SELECTED_PRODUCT.id,
        productName: SELECTED_PRODUCT.name,
        validity: SELECTED_VALIDITY.label,
        price,
        couponCode: APPLIED_COUPON && APPLIED_COUPON.valid ? APPLIED_COUPON.code : '',
      }),
    }).catch(() => {});

    const lines = [
      'Hello Movies Flix,',
      'I want to order:',
      `Product: ${SELECTED_PRODUCT.name}`,
      `Validity: ${SELECTED_VALIDITY.label}`,
      `Price: ${fmtBDT(price)}`,
      '',
      'Please tell me how I can make the payment.',
    ];
    const waNumber = toWhatsAppNumber(SETTINGS.whatsapp);
    const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
    $('#orderModal').classList.remove('show');
  });

  // ---------- Reviews ----------
  async function loadReviews() {
    try {
      const { reviews } = await api('/reviews');
      renderReviews(reviews || []);
    } catch (e) {
      $('#reviewsGrid').innerHTML = `<p class="empty-state" style="grid-column:1/-1;">Reviews are unavailable right now.</p>`;
    }
  }

  function renderReviews(reviews) {
    const grid = $('#reviewsGrid');
    if (!reviews.length) {
      grid.innerHTML = `<p class="empty-state" style="grid-column:1/-1;">No reviews yet — be the first to share your experience!</p>`;
      return;
    }
    grid.innerHTML = reviews.slice(0, 9).map((r) => `
      <div class="review-card glass">
        <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
        <p class="review-text">"${esc(r.text)}"</p>
        <div class="review-meta">
          <div class="review-avatar">${esc(r.name.charAt(0).toUpperCase())}</div>
          <div>
            <div class="review-name">${esc(r.name)}</div>
            ${r.product ? `<div class="review-product">${esc(r.product)}</div>` : ''}
          </div>
        </div>
      </div>
    `).join('');
  }

  $('#writeReviewBtn').addEventListener('click', () => {
    const form = $('#reviewForm');
    form.style.display = form.style.display === 'none' ? 'flex' : 'none';
    if (form.style.display === 'flex') form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  let currentRating = 5;
  $all('#ratingInput span').forEach((star) => {
    star.addEventListener('click', () => {
      currentRating = Number(star.dataset.v);
      $all('#ratingInput span').forEach((s) => s.classList.toggle('filled', Number(s.dataset.v) <= currentRating));
    });
  });
  $all('#ratingInput span').forEach((s) => s.classList.toggle('filled', Number(s.dataset.v) <= currentRating));

  $('#reviewForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = $('#reviewFormMsg');
    const payload = {
      name: $('#revName').value.trim(),
      product: $('#revProduct').value.trim(),
      rating: currentRating,
      text: $('#revText').value.trim(),
    };
    try {
      const res = await api('/reviews', { method: 'POST', body: JSON.stringify(payload) });
      msg.className = 'form-msg show success';
      msg.textContent = res.message || 'Thanks! Your review will appear after approval.';
      e.target.reset();
      currentRating = 5;
      $all('#ratingInput span').forEach((s) => s.classList.toggle('filled', Number(s.dataset.v) <= currentRating));
    } catch (err) {
      msg.className = 'form-msg show error';
      msg.textContent = err.message || 'Could not submit review.';
    }
  });

  // View more reviews (external site)
  $('#viewMoreReviewsBtn').addEventListener('click', () => {
    const url = (SETTINGS && SETTINGS.externalReviewUrl) || 'https://moviesflix-review.lovable.app/';
    const iframe = $('#reviewsIframe');
    iframe.src = url;
    $('#reviewsModal').classList.add('show');
    // Fallback: if the external site refuses to be framed, open a new tab too
    // so the customer is never stuck looking at a blank panel.
    setTimeout(() => {
      try {
        if (!iframe.contentWindow) window.open(url, '_blank', 'noopener');
      } catch (e) { /* cross-origin access is expected and fine */ }
    }, 1200);
  });
  $('#closeReviewsModal').addEventListener('click', () => {
    $('#reviewsModal').classList.remove('show');
    $('#reviewsIframe').src = '';
  });
  $('#reviewsModal').addEventListener('click', (e) => {
    if (e.target.id === 'reviewsModal') { $('#reviewsModal').classList.remove('show'); $('#reviewsIframe').src = ''; }
  });

  // ---------- FAQ ----------
  $all('.faq-item').forEach((item) => {
    $('.faq-q', item).addEventListener('click', () => {
      const wasOpen = item.classList.contains('open');
      $all('.faq-item').forEach((i) => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });

  // ---------- Nav ----------
  $('#navToggle').addEventListener('click', () => $('#navLinks').classList.toggle('open'));
  $all('#navLinks a').forEach((a) => a.addEventListener('click', () => $('#navLinks').classList.remove('open')));

  // ---------- Reveal on scroll ----------
  function initReveal() {
    if (!('IntersectionObserver' in window)) { $all('.reveal').forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); } });
    }, { threshold: 0.15 });
    $all('.reveal').forEach((el) => io.observe(el));
  }

  // ---------- Init ----------
  $('#year').textContent = new Date().getFullYear();
  initReveal();
  loadSettings();
  loadProducts();
  loadReviews();
})();
