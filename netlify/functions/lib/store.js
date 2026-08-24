// Thin wrapper around Netlify Blobs, used as the project's database.
// Netlify Blobs is provisioned automatically for every Netlify site, so no
// external database or connection string is required to run this project.
const { getStore } = require('@netlify/blobs');

function store(name) {
  return getStore({ name, consistency: 'strong' });
}

async function getJSON(storeName, key, fallback) {
  const s = store(storeName);
  const val = await s.get(key, { type: 'json' });
  return val === null || val === undefined ? fallback : val;
}

async function setJSON(storeName, key, value) {
  const s = store(storeName);
  await s.setJSON(key, value);
  return value;
}

const DEFAULT_SETTINGS = {
  siteName: 'Movies Flix',
  siteDescription: 'Premium digital subscriptions — Netflix, Prime Video, Spotify and more, delivered fast.',
  logo: '/assets/logo.svg',
  favicon: '/assets/favicon.svg',
  whatsapp: '01606291078',
  facebook: 'https://www.facebook.com/tv.moviesflix',
  metaPixelId: '',
  metaPixelEnabled: false,
  heroTitle: 'Stream everything you love.',
  heroSubtitle: 'Netflix, Prime Video, Spotify and more — genuine subscriptions, unbeatable prices, delivered over WhatsApp in minutes.',
  promoText: 'Limited-time launch pricing on every plan.',
  countdown: {
    enabled: false,
    title: 'Special Offer Ends In',
    endDate: '',
    message: 'This offer has ended, but check back soon for the next one.',
  },
  reviewsEnabled: true,
  externalReviewUrl: 'https://moviesflix-review.lovable.app/',
  updatedAt: new Date().toISOString(),
};

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_PRODUCTS = [
  {
    id: uid('prod'),
    name: 'Netflix',
    image: '/assets/products/netflix.svg',
    category: 'Streaming',
    description: 'Full HD & 4K streaming, thousands of movies and shows.',
    details: 'Private profile on a genuine Netflix subscription. Works on TV, mobile, laptop and tablet.',
    featured: true,
    popular: true,
    active: true,
    badge: 'Best Seller',
    order: 1,
    validities: [
      { id: uid('val'), label: '1 Month', months: 1, price: 200, active: true },
      { id: uid('val'), label: '3 Months', months: 3, price: 550, active: true },
      { id: uid('val'), label: '6 Months', months: 6, price: 1000, active: true },
      { id: uid('val'), label: '12 Months', months: 12, price: 1800, active: true },
    ],
  },
  {
    id: uid('prod'),
    name: 'Prime Video',
    image: '/assets/products/prime.svg',
    category: 'Streaming',
    description: 'Amazon Prime Video with a huge library of movies & originals.',
    details: 'Genuine Prime Video access. Instant delivery after payment confirmation.',
    featured: true,
    popular: false,
    active: true,
    badge: '',
    order: 2,
    validities: [
      { id: uid('val'), label: '1 Month', months: 1, price: 150, active: true },
      { id: uid('val'), label: '3 Months', months: 3, price: 400, active: true },
      { id: uid('val'), label: '12 Months', months: 12, price: 1300, active: true },
    ],
  },
  {
    id: uid('prod'),
    name: 'Netflix + Prime Video',
    image: '/assets/products/combo.svg',
    category: 'Combo',
    description: 'The ultimate streaming combo — Netflix and Prime Video together.',
    details: 'Bundle pricing for both platforms, delivered together.',
    featured: true,
    popular: true,
    active: true,
    badge: 'Limited Offer',
    order: 3,
    validities: [
      { id: uid('val'), label: '1 Month', months: 1, price: 320, active: true },
      { id: uid('val'), label: '3 Months', months: 3, price: 900, active: true },
    ],
  },
  {
    id: uid('prod'),
    name: 'Spotify',
    image: '/assets/products/spotify.svg',
    category: 'Music',
    description: 'Ad-free music streaming with unlimited skips and offline mode.',
    details: 'Individual Spotify Premium account or family plan slot, depending on availability.',
    featured: false,
    popular: true,
    active: true,
    badge: '',
    order: 4,
    validities: [
      { id: uid('val'), label: '1 Month', months: 1, price: 130, active: true },
    ],
  },
];

async function ensureSeeded() {
  const settings = await getJSON('settings', 'main', null);
  if (!settings) {
    await setJSON('settings', 'main', DEFAULT_SETTINGS);
  }
  const products = await getJSON('products', 'list', null);
  if (!products) {
    await setJSON('products', 'list', DEFAULT_PRODUCTS);
  }
  const reviews = await getJSON('reviews', 'list', null);
  if (!reviews) {
    await setJSON('reviews', 'list', []);
  }
  const coupons = await getJSON('coupons', 'list', null);
  if (!coupons) {
    await setJSON('coupons', 'list', []);
  }
  const orders = await getJSON('orders', 'list', null);
  if (!orders) {
    await setJSON('orders', 'list', []);
  }
  const analytics = await getJSON('analytics', 'summary', null);
  if (!analytics) {
    await setJSON('analytics', 'summary', { products: {}, daily: {} });
  }
}

module.exports = { store, getJSON, setJSON, uid, ensureSeeded, DEFAULT_SETTINGS };
