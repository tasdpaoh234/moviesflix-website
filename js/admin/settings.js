(async () => {
  function toLocalInputValue(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  async function loadSettings() {
    try {
      const { settings } = await adminApi('/settings');
      document.getElementById('sSiteName').value = settings.siteName || '';
      document.getElementById('sFavicon').value = settings.favicon || '';
      document.getElementById('sSiteDescription').value = settings.siteDescription || '';
      document.getElementById('sLogo').value = settings.logo || '';
      document.getElementById('sWhatsapp').value = settings.whatsapp || '';
      document.getElementById('sFacebook').value = settings.facebook || '';
      document.getElementById('sHeroTitle').value = settings.heroTitle || '';
      document.getElementById('sHeroSubtitle').value = settings.heroSubtitle || '';
      document.getElementById('sPromoText').value = settings.promoText || '';
      document.getElementById('sCountdownEnabled').checked = !!(settings.countdown && settings.countdown.enabled);
      document.getElementById('sCountdownTitle').value = (settings.countdown && settings.countdown.title) || '';
      document.getElementById('sCountdownEnd').value = toLocalInputValue(settings.countdown && settings.countdown.endDate);
      document.getElementById('sCountdownMessage').value = (settings.countdown && settings.countdown.message) || '';
      document.getElementById('sReviewsEnabled').checked = settings.reviewsEnabled !== false;
      document.getElementById('sExternalReviewUrl').value = settings.externalReviewUrl || '';
      document.getElementById('sPixelEnabled').checked = !!settings.metaPixelEnabled;
      document.getElementById('sPixelId').value = settings.metaPixelId || '';
    } catch (e) {
      adminToast(e.message, 'error');
    }
  }

  document.getElementById('settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('saveSettingsBtn');
    btn.disabled = true;
    btn.textContent = 'Saving…';

    const endDateVal = document.getElementById('sCountdownEnd').value;
    const payload = {
      siteName: document.getElementById('sSiteName').value.trim(),
      favicon: document.getElementById('sFavicon').value.trim(),
      siteDescription: document.getElementById('sSiteDescription').value.trim(),
      logo: document.getElementById('sLogo').value.trim(),
      whatsapp: document.getElementById('sWhatsapp').value.trim(),
      facebook: document.getElementById('sFacebook').value.trim(),
      heroTitle: document.getElementById('sHeroTitle').value.trim(),
      heroSubtitle: document.getElementById('sHeroSubtitle').value.trim(),
      promoText: document.getElementById('sPromoText').value.trim(),
      countdown: {
        enabled: document.getElementById('sCountdownEnabled').checked,
        title: document.getElementById('sCountdownTitle').value.trim(),
        endDate: endDateVal ? new Date(endDateVal).toISOString() : '',
        message: document.getElementById('sCountdownMessage').value.trim(),
      },
      reviewsEnabled: document.getElementById('sReviewsEnabled').checked,
      externalReviewUrl: document.getElementById('sExternalReviewUrl').value.trim(),
      metaPixelEnabled: document.getElementById('sPixelEnabled').checked,
      metaPixelId: document.getElementById('sPixelId').value.trim(),
    };

    try {
      await adminApi('/settings', { method: 'PUT', body: JSON.stringify(payload) });
      adminToast('Settings saved', 'success');
    } catch (e) {
      adminToast(e.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save All Settings';
    }
  });

  document.getElementById('passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = document.getElementById('curPassword').value;
    const newUsername = document.getElementById('newUsername').value.trim();
    const newPassword = document.getElementById('newPassword').value;
    if (!newUsername && !newPassword) {
      adminToast('Enter a new username and/or a new password.', 'error');
      return;
    }
    try {
      const res = await adminApi('/auth-change-credentials', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newUsername, newPassword }),
      });
      adminToast(`Login details updated${res.username ? ` — username is now "${res.username}"` : ''}`, 'success');
      e.target.reset();
    } catch (err) {
      adminToast(err.message, 'error');
    }
  });

  loadSettings();
})();
