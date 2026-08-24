# Movies Flix — Digital Products Website

A complete storefront + admin panel for reselling digital subscriptions (Netflix, Prime Video, Spotify, etc.), built to deploy on **Netlify** with zero external services to configure.

- **Customer site**: dark, glassmorphism, Netflix-inspired design. No accounts, no payment forms — customers pick a product + validity and are redirected to WhatsApp with a ready-made order message.
- **Admin panel**: full CRUD for products, pricing/validity, reviews (moderation queue), coupons, order-intent tracking, analytics, and site settings — all protected behind login.
- **Backend**: Netlify Functions (serverless) + **Netlify Blobs** as the database. Netlify Blobs is provisioned automatically for every Netlify site, so there is nothing to sign up for or configure — it just works after you deploy.

---

## ⚠️ About the logo

The prompt for this build said a Movies Flix logo would be uploaded, but **no file came through with the request**, so I could not use your official logo. I've placed an original placeholder wordmark at `assets/logo.svg` (used in the header, footer, admin panel, and favicon) so the site isn't broken while you get the real file in place.

**To use your real logo:** replace `assets/logo.svg` with your actual logo file (SVG, PNG, whatever you have), then update the **Logo URL** field in **Admin → Settings → General** if the filename changes. The same applies to `assets/favicon.svg` for the browser tab icon, and the four files in `assets/products/` — those are original abstract icons I created for Netflix/Prime/Combo/Spotify (not the real brand logos, to avoid reproducing trademarked artwork); swap them for real product images from Admin → Products if you'd like.

---

## 1. Deploying to Netlify

⚠️ **Do not use "Netlify Drop" (the drag-and-drop box on the Netlify dashboard / app.netlify.com/drop).** Netlify Drop is a plain static-file host — it never runs `npm install`, so the one required package (`@netlify/blobs`, used for the database) won't be installed and every function will fail with a "Login failed" / 500-style error. Use one of the two options below instead — both run a real build.

**Option A — Connect a Git repository (recommended):**
1. Push this project to a new GitHub/GitLab/Bitbucket repository.
2. In Netlify: **Add new site → Import an existing project**, pick the repo.
3. Build settings are already defined in `netlify.toml` — leave them as detected:
   - Publish directory: `.`
   - Functions directory: `netlify/functions`
4. Click **Deploy site**. Netlify will run `npm install` automatically before bundling the functions — no environment variables are required.

**Option B — Netlify CLI (no Git needed):**
```bash
npm install -g netlify-cli   # if you don't have it yet
cd moviesflix
npm install                  # installs @netlify/blobs locally
netlify deploy --prod        # bundles node_modules into the deploy for you
```

If you've already deployed via Netlify Drop and are seeing login errors, just redeploy using Option A or B above — the same site URL will start working once the functions have their dependency installed.

## 2. First login

Look for a tiny, unlabeled dot in the **bottom-left corner** of the customer website (it's intentionally subtle so casual visitors won't notice it) — click it to open the Admin Login page. Authentication is entirely server-side (see `netlify/functions/auth-login.js`); no credentials of any kind are stored in the frontend code, so the button being discoverable poses no security risk on its own.

```
Username: tasinkh@#
Password: tasinkh@#
```

⚠️ Note: you set the username and password to the same value. That works, but if it was a typo, change it now — from **Admin → Settings → Security**, enter your current password once, then set a new username and/or new password (either field can be left blank to keep it unchanged). Change it periodically for good security hygiene.

The password is never stored or shipped in plaintext — it's salted and hashed (Node's built-in `scrypt`) and kept in Netlify Blobs, and the admin session is a signed, HttpOnly cookie (not readable by frontend JavaScript).

## 3. How the data storage works

Everything (products, reviews, settings, coupons, order intents, analytics) is stored in **Netlify Blobs**, a key-value store built into every Netlify site. There's no database URL, API key, or external account to set up — Netlify provisions it automatically the first time a function runs on your deployed site. Data persists across deploys and browser refreshes.

The very first time each collection is read, the site seeds sensible defaults (the four demo products, default settings, the admin account, etc.) so the site is fully functional immediately after deploy.

## 4. Environment variables (optional)

None are required. See `.env.example` for the one optional variable (`JWT_SECRET`, for rotating the admin session signing key yourself). If you don't set it, a secure random secret is generated once and stored in Blobs automatically.

## 5. Project structure

```
/index.html                  Customer website (single page: home, products, how-to-order, reviews, FAQ, contact)
/css/style.css                Customer site styles
/js/main.js                   Customer site logic (products, search/filter, order modal, WhatsApp, analytics, Meta Pixel)
/admin/*.html                 Admin pages (login, dashboard, products, reviews, orders, coupons, analytics, settings)
/css/admin.css                Admin panel styles
/js/admin/*.js                Admin page logic + shared shell/auth guard
/assets/                      Logo, favicon, product icons
/netlify/functions/           Serverless API (see below)
/netlify.toml                 Netlify build, redirects, security headers
/package.json                 Function dependencies (@netlify/blobs, bcryptjs, jsonwebtoken)
```

### API endpoints (`/.netlify/functions/...`)

| Endpoint | Methods | Auth | Purpose |
|---|---|---|---|
| `auth-login` | POST | — | Admin login, sets session cookie |
| `auth-logout` | POST | — | Clears session cookie |
| `auth-check` | GET | — | Used by admin pages to verify session |
| `auth-change-credentials` | POST | admin | Change admin username and/or password |
| `products` | GET/POST/PUT/DELETE | GET public / writes admin | Product catalog CRUD |
| `reviews` | GET/POST/PUT/DELETE | GET+POST public / PUT+DELETE admin | Review submission + moderation |
| `settings` | GET/PUT | GET public / PUT admin | Site configuration |
| `track` | POST | — | Records view / order-click / whatsapp-click / validity-select events |
| `analytics` | GET | admin | Aggregated dashboard stats |
| `coupons` | GET/POST/PUT/DELETE | admin | Coupon management |
| `validate-coupon` | POST | — | Public coupon validation at checkout |
| `orders` | GET/POST/PUT/DELETE | POST public / rest admin | Order-intent tracking |

## 6. Feature checklist (per the original brief)

- [x] Customer website: Home, Products, How to Order, FAQ, Reviews, Contact
- [x] Admin panel with a discreet, unlabeled entry point on the customer site, protected routes, session expiry (12h)
- [x] Product CRUD: name, image, description, details, category, validity+pricing, order, popular/featured/active toggles, duplicate
- [x] Per-product validity options (1–12 months, individually priced, enable/disable)
- [x] Order Now → validity selection → price shown → WhatsApp redirect with pre-filled message, no payment form
- [x] WhatsApp number & Facebook URL editable from Settings, converted to international format automatically
- [x] Review moderation (pending/approved/rejected, publish/unpublish, edit, delete) — nothing is public until approved
- [x] "View More Reviews" button opens the external review site (iframe first, new-tab fallback)
- [x] Product search (name/category/keyword) + filters (All/Popular/Featured), no page reload
- [x] Optional countdown banner, configurable from Settings
- [x] Coupon system: percentage/fixed, expiry, usage limit, enable/disable
- [x] Analytics: views, order clicks, WhatsApp clicks, conversion rate, most viewed/ordered, daily trend
- [x] Order-intent tracking with manual status (New/Contacted/Paid/Completed/Cancelled)
- [x] Meta Pixel ID configurable from Settings, not hard-coded
- [x] Responsive, mobile-first, dark glassmorphism design
- [x] Security: salted scrypt password hashing, HttpOnly HMAC-signed session cookie, input sanitization on every write endpoint, `noindex` on admin pages, no admin credentials in frontend code

## 7. A few honest notes

- **Coupons & payments**: there's no payment gateway (as specified) — coupon "usage" is counted when a customer applies a code at checkout, not when payment is confirmed, since payment happens over WhatsApp outside this site. If you later add a real payment step, wire the usage counter to that instead.
- **"View More Reviews" iframe**: some sites block being embedded in an iframe (via `X-Frame-Options`/CSP) as a security measure on their end — that's outside this project's control. The button also opens the page in a new tab so customers are never stuck with a blank panel.
- **Analytics storage**: kept simple and dependency-free (aggregated counters + a 90-day daily rollup) rather than a full event log, to stay fast on Netlify Blobs. It's enough to answer "what's popular" and "is it working," which is what the brief asked for.
