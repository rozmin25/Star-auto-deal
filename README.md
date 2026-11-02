# Star Auto Deal

A complete car-dealership website: public inventory with search and filters, car pages with photo galleries, customer enquiry / callback / contact forms with email notifications, WhatsApp and call buttons, and a secure admin dashboard where the owner manages cars, photos, enquiries and all business details without touching code.

> **Status:** all development stages are complete (foundation, public site, admin, enquiries + email, security, SEO / accessibility / performance, testing and production preparation). Demo cars and placeholder business details must be replaced with real ones before launch; see the go-live checklist.

## Look and feel
The site uses a clean **light theme** (white and soft grey with a deep red accent). Every colour is defined once, by role, in `tailwind.config.ts`, and both the public pages and the admin use the same names, so the whole look can be changed in one place:

| Name | Used for | Now |
|---|---|---|
| `surface` | page background | `#f6f6f8` |
| `card` | header, cards, inputs | `#ffffff` |
| `subtle` | quiet fills, hover backgrounds | `#ececf0` |
| `line` / `line-strong` | card borders / input and button outlines | `#e2e2e8` / `#8d8d99` |
| `fg` / `fg-muted` / `fg-subtle` | text: normal / secondary / tertiary | `#16161d` / `#454552` / `#5c5c6b` |
| `accent` / `accent-dark` / `accent-text` | brand red: buttons / hover / links | `#b3202a` / `#8f1a22` / `#b3202a` |

White text is used on `accent` buttons, so keep `accent` dark enough (the accessibility tests fail if text becomes hard to read). The logo (`src/components/site/Logo.tsx`), browser-tab icon, home-screen icon and link-preview image (`src/app/icon.tsx`, `apple-icon.tsx`, `opengraph-image.tsx`) share one badge design; the badge colour is the `#b3202a` in those files.

## Tech stack
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · PostgreSQL · Prisma ORM · Zod · argon2id (`@node-rs/argon2`) · Cloudinary (photos) · Resend (email). Designed for Vercel + Neon/Supabase + Cloudinary + Resend, but nothing is tied to one provider: any Node 20 host, any PostgreSQL, and the image/email layers sit behind small interfaces (`src/lib/images`, `src/lib/email`).

## Quick start (local)
Requirements: Node.js 20.9+ and a PostgreSQL database (local, Neon or Supabase).
```bash
npm install
cp .env.example .env            # fill in DATABASE_URL and AUTH_SECRET at minimum
npm run db:deploy               # creates all tables from the shipped migration
ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='a long passphrase' npm run db:seed
npm run dev                     # http://localhost:3000   (admin: /admin/login)
```
Without Cloudinary keys, development saves photos to a git-ignored `.local-uploads/` folder, so you can try everything locally. In production there is no such fallback.

## Environment variables
Copy `.env.example` to `.env` (never commit `.env`). On Vercel, add the same names under *Project Settings > Environment Variables*.

| Variable | Required | What it is |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string. For a hosted database add `?sslmode=require` (Neon/Supabase). Optionally `&connection_limit=5` to cap connections per server instance |
| `AUTH_SECRET` | yes | 32+ random characters used to protect sessions. Generate: `openssl rand -base64 48`. Changing it signs everyone out |
| `NEXT_PUBLIC_SITE_URL` | yes (production) | Your real public address, e.g. `https://www.yourdomain.com`, no trailing slash. Used for canonical links, share previews, sitemap and emails. **Baked in at build time**: set it before building/deploying |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | production | Photo storage (see below) |
| `EMAIL_API_KEY`, `EMAIL_FROM` | recommended | Enquiry notification emails via Resend, e.g. `EMAIL_FROM="Star Auto Deal <enquiries@yourdomain.com>"` |
| `ADMIN_EMAIL` | recommended | Seeds the first admin login and is the fallback address for enquiry emails |
| `SEED_ADMIN_NAME`, `SEED_ADMIN_PASSWORD` | seeding only | First admin's name and password (12+ characters, not guessable). Remove the password from `.env` afterwards |
| `SEED_DEMO_CARS` | seeding only | Set to `false` in production so no sample cars are created |

`CLOUDINARY_API_BASE_URL` and `EMAIL_API_BASE_URL` exist only to point automated tests at mock servers. Never set them in production (the app logs a warning if you do).

## Database: setup, migrations and seeding
1. **Create a database.** Neon (neon.tech) or Supabase both have free tiers. Copy the *direct* connection string into `DATABASE_URL` and keep `?sslmode=require`.
2. **Apply the schema.** `prisma/migrations/` contains the complete, ready-made migration. Run `npm run db:deploy` (that is `prisma migrate deploy`). It is safe to run repeatedly and is what the Vercel build runs on every deploy.
3. **Seed.** `npm run db:seed` creates the business-settings row (with clearly labelled placeholder details), the first admin user and, only when `SEED_DEMO_CARS=true`, four fictional demo cars. Demo cars are opt-in so a production seed cannot accidentally publish fictional stock. It never overwrites an existing admin or settings.
4. **Changing the schema later** (developers only): edit `prisma/schema.prisma`, run `npm run db:migrate -- --name what_changed`, commit the new folder under `prisma/migrations/`, deploy. Migrations only move forward; make changes additive so an older deployment keeps working.
5. **If you set up an earlier development version** that created its own migrations, delete that throw-away development database (or run `npx prisma migrate reset` on it) and start again from step 2. Do not mix histories.

## Admin account
- **First admin:** created by the seed from `ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. Sign in at `/admin/login`.
- **Change password:** Admin > Account > Change password (12+ characters; common, repetitive or name-based passwords are refused; other devices are signed out).
- **Forgot the password?** There is deliberately no email reset link. From any computer with the project and the production `DATABASE_URL`:
  ```bash
  ADMIN_EMAIL=you@example.com NEW_ADMIN_PASSWORD='a new long passphrase' npm run admin:reset-password
  ```
  It applies the same password rules, signs the user out everywhere and lifts any sign-in lockout.
- Repeated wrong passwords lock sign-in for 15 minutes (this protects the owner from guessers).

## Cloudinary (photos)
1. Create a free account at cloudinary.com. On the dashboard copy the *Cloud name*, *API key* and *API secret*.
2. Put them in `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (locally and on your host).
3. Photos are checked on the server (JPG/PNG/WebP only, real file contents, max 4 MB) and uploaded from the server, so the secret never reaches the browser. The admin's browser first shrinks large phone photos to at most 2000 px, which keeps uploads small and removes location metadata.
4. Photos are stored in the `star-auto-deal/cars` folder of your Cloudinary media library and removed from it when you delete a photo or car.

## Email notifications (Resend)
1. Create an account at resend.com, add and verify your sending domain (a few DNS records), then create an API key.
2. Set `EMAIL_API_KEY` and `EMAIL_FROM` (an address on the verified domain). For a quick test only, `onboarding@resend.dev` works but can only deliver to your own Resend account email.
3. Notifications go to the business email in *Admin > Contact information* (fallback: `ADMIN_EMAIL`). Each enquiry is saved first; if email is missing or fails, the enquiry is still stored and Admin > Enquiries shows "Email notification not sent".
4. After setting up, submit a test enquiry from the Contact page and confirm the email arrives (check spam the first time).

## Local development
`npm run dev` (hot reload) · `npm run check` (typecheck + lint + unit tests) · `npm run db:studio` (browse the database). Photos fall back to `.local-uploads/`; emails are skipped when no key is set; everything else behaves like production. Useful: `npm run lint`, `npm test`.

## Production build
```bash
npm run build      # prisma generate + next build
npm run start      # serves on port 3000
```
At start-up the server checks its own configuration and prints warnings (as JSON lines with `"level":"config"`) if something is wrong: site URL not https, weak `AUTH_SECRET`, missing Cloudinary/email settings, test-only overrides, or a remote database without `sslmode=require`. Required settings that are missing stop the server with a clear message.

## Deploying to Vercel (recommended)
1. **Push the code** to a private GitHub repository (`.env` is git-ignored; check that no secrets are committed).
2. **Create the database** (Neon: pick the region closest to your customers) and copy the connection string with `?sslmode=require`.
3. **Import the repository** in Vercel (Framework: Next.js). In *Settings > General > Build & Development* set **Build Command** to `npm run vercel-build` (it generates the Prisma client, applies pending migrations, then builds). Set the project's **Function Region** near the database.
4. **Add environment variables** (Production): `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL` (your final https address), `CLOUDINARY_*`, `EMAIL_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAIL`.
5. **Deploy.** The first build creates the tables.
6. **Seed once** from your computer, pointing at the production database:
   ```bash
   DATABASE_URL='postgresql://...?sslmode=require' SEED_DEMO_CARS=false \
   ADMIN_EMAIL=owner@yourdomain.com SEED_ADMIN_PASSWORD='a long passphrase' npm run db:seed
   ```
7. **Domain:** *Settings > Domains > add* your domain and create the DNS records Vercel shows. HTTPS is automatic. If you change the domain later, update `NEXT_PUBLIC_SITE_URL` and redeploy.
8. **Sign in** at `https://yourdomain/admin/login`, change the password, and fill in *Contact information, Business information, Business hours, Social links* and *Homepage settings*.

### Go-live checklist
- [ ] `NEXT_PUBLIC_SITE_URL` is the real https address and the site was rebuilt after setting it
- [ ] Admin password changed; `SEED_ADMIN_PASSWORD` removed from every `.env` and shell history
- [ ] Real phone, WhatsApp (with country code), email, address, Maps link, hours and Instagram saved in Admin
- [ ] Demo cars deleted (Admin > All cars > "Remove demo cars") and real cars added with photos
- [ ] FAQs reviewed and extended in Admin > FAQs (the seed adds generic samples)
- [ ] About text replaced with the dealership's own words; Privacy Policy and Terms reviewed (they are drafts, not legal advice)
- [ ] Test enquiry, callback and contact form sent: stored in Admin and email received
- [ ] Test photo upload works; test WhatsApp and Call buttons on a phone
- [ ] `/api/health` returns `{"status":"ok"}`; an uptime monitor (e.g. UptimeRobot) watches it
- [ ] Sitemap submitted in Google Search Console; Google Business Profile created with the same name/address/phone
- [ ] Two-factor authentication enabled on GitHub, Vercel, the database host, Cloudinary and Resend

## Running the site
**Backups.** Neon keeps point-in-time history (length depends on your plan); also take a manual copy before big changes: `pg_dump "$DATABASE_URL" > backup-$(date +%F).sql`. Restore into an empty database with `psql "$NEW_DATABASE_URL" < backup.sql`. Photos live in Cloudinary, not the database; they persist there independently (download from the Cloudinary media library if you want a copy).

**Updating the site.** Push to GitHub; Vercel builds and applies new migrations automatically. Run `npm run check` first.

**Rolling back.** In Vercel, open *Deployments* and *Promote to Production* on the previous good deployment. Database migrations only move forward, which is why they should be additive; to undo data changes, restore from a backup.

**Logs and monitoring.** Vercel > Logs. Search for `"level":"security"` (failed or blocked sign-ins, password changes) and `"level":"config"` (start-up warnings). Customers only ever see friendly error pages; technical detail stays in the logs.

**Rotating secrets.** If a key may have leaked: create a new one at the provider, update the environment variable on Vercel, redeploy, then revoke the old key. Changing `AUTH_SECRET` signs everyone out.

**Troubleshooting**

| Symptom | Likely cause and fix |
|---|---|
| "Photo storage is not configured" | `CLOUDINARY_*` variables missing on the host; add and redeploy |
| Photos upload but do not display | Photo host not allowed: images must come from `res.cloudinary.com` (see `next.config.ts`) |
| Enquiries saved but "Email notification not sent" | `EMAIL_API_KEY` / `EMAIL_FROM` missing, or sending domain not verified in Resend; check the Vercel logs |
| Links/sitemap/share previews show `localhost` | `NEXT_PUBLIC_SITE_URL` not set before the build; set it and redeploy |
| "Too many sign-in attempts" | Wait 15 minutes, or run the password-reset command above (it also lifts lockouts) |
| Cannot sign in at all | Reset the password with `npm run admin:reset-password` |
| Build fails at `prisma migrate deploy` | `DATABASE_URL` wrong or missing `sslmode=require`; use the database's direct connection string |

## Admin dashboard (`/admin`)
Sign in with the admin email/password. From the sidebar the owner can:
- **FAQs:** add, edit, hide, reorder and delete the questions shown on the FAQs page (and the first five on the home page). Sample questions are created by the seed; review them and add your own (finance, documents, test drives, warranty, trade-ins) only where it is true for your dealership.
- **Inventory:** add, edit, mark sold/available, feature, and delete cars; upload, reorder, choose the main photo of, and delete photos. Slugs are generated automatically and stay stable after creation. A search/status filter helps in large inventories.
- **Enquiries:** view car enquiries, callback requests and contact-form messages, see whether the notification email went out, and set status (New / Contacted / Follow-up / Closed).
- **Website:** homepage headline/description and whether sold cars stay visible publicly, business name/address/Maps link, phone/WhatsApp/email, Instagram and other social links, opening hours. Everything is stored in the database and shown across the public site immediately.
- **Account:** change password and log out.

The dashboard shows a "To finish setting up" list (placeholder phone, address, hours, demo cars, email and photo storage).

## Customer enquiries
Forms: the Contact page, and *Enquire Now* / *Request Callback* on every car page (the car is attached automatically). Everything is saved to the database first. Spam protection: hidden trap field, minimum fill time, link-spam filter, and database-backed rate limits (5 per 10 minutes per visitor, 3 per hour per phone number, 200 per hour overall). Visitors are identified by the `x-forwarded-for` header set by the hosting proxy (Vercel sets it).

## SEO, accessibility, performance and mobile
**Search engines.** Every page has a unique title, description, canonical URL, Open Graph / Twitter share tags and a single `<h1>`. Car pages use the car's own main photo for link previews (WhatsApp, Instagram, Facebook), plus Car + Offer + Breadcrumb structured data (price, mileage, fuel, availability). The home page publishes dealership structured data, but only details you actually entered; placeholder details are never published. Filtered, searched and sorted inventory URLs are `noindex` (they duplicate `/cars`); plain `?page=2` is indexed. Demo cars are never indexed or listed in the sitemap. `/sitemap.xml` (cars, with photos and last-modified dates) and `/robots.txt` are generated automatically; sold cars follow the "show sold cars" setting. A default share image and site icons are generated by the app.

**Accessibility (WCAG 2.2 AA).** Skip-to-content link, one `<main>` landmark per page, visible keyboard focus rings, form errors linked to their fields with focus moved to the first problem, colour contrast checked, "reduce motion" respected, and no horizontal scrolling at 320 px (400% zoom). Checked with the axe engine on every public and admin page at desktop and phone sizes.

**Mobile.** Responsive from 320 px to 1920 px. On phones: detailed filters sit behind a *Filters* button, a sticky Call / WhatsApp / Enquire bar appears on car pages, photo galleries swipe, and every tap target is at least 44 px tall.

**Speed.** Photos are served through the Next.js image optimizer (responsive sizes, WebP/AVIF, lazy loading, the first photo preloaded). First-load JavaScript is about 100-125 KB gzipped. Pages are rendered per request (required for the per-request security nonce), with indexed database queries: 4 for a car page, about 10 for the inventory, and the count does not grow with the number of cars. Public pages use `Cache-Control: private, no-cache` so the browser's Back button is instant.

**After you go live.** (1) Set `NEXT_PUBLIC_SITE_URL` and rebuild. (2) Add the site in Google Search Console and submit `https://yourdomain/sitemap.xml`. (3) Test a car link with Google's Rich Results Test and by pasting it into WhatsApp. (4) Replace the placeholder About text and the illustrated hero with your own words and photos. (5) Create / claim your Google Business Profile with the same name, address and phone as the Admin settings.

## Security
**Authentication and sessions.** Passwords are hashed with argon2id (never stored in plain text) and must be 12+ characters, not a common password, and not built from the business name, email or name. Sign-in issues a new random 256-bit token every time, stored only as an HMAC hash in the database; the browser cookie is HttpOnly, SameSite=Lax, and `__Host-`prefixed + Secure in production. Sessions expire after 7 days, or after 12 hours without activity; changing the password signs out every other device.

**Brute-force and spam protection.** Sign-in is limited per visitor (20 / 15 min), per visitor + account (5 / 15 min) and per account (30 / 15 min), and a successful sign-in resets the account counter. Password changes are limited to 5 attempts / 15 min. Public forms: 5 per 10 minutes per visitor, 3 per hour per phone number, 200 per hour overall, plus a hidden trap field, minimum fill time and a link-spam filter. `/api/health` is limited to 120 / minute. Counters live in PostgreSQL (so they work on serverless hosting) and store only hashes, never raw IPs, emails or phone numbers.

**Authorization.** Every admin page, server action and API route checks the session on the server; hiding a button is never the protection. Only the `ADMIN` role can change site settings.

**Browser protections.** A per-request-nonce Content-Security-Policy (no inline or eval scripts, no framing, no plugins, images only from this site and Cloudinary), plus `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and HSTS in production. Admin pages are `no-store` and `noindex`. Next.js server actions reject cross-origin requests; the photo-upload endpoint independently checks the request origin.

**Input handling.** All input is validated on the server with Zod and only whitelisted fields are saved (so extra fields cannot set things like `isDemo`, `status` or `id`). Database access is parameterised (Prisma), control characters are stripped from text, React escapes all output, and customer text in emails is HTML-escaped. Uploads are checked by size, extension, declared type and the file's real contents (JPG/PNG/WebP only), and stored under random server-generated names.

**Errors and secrets.** Customers only see friendly messages; technical detail goes to the server log. Secrets exist only in environment variables (`.env` is git-ignored) and were verified absent from every client file and page response. Security events (failed/blocked sign-ins, password changes) are written to the server log as JSON with hashed identifiers.

**Known limitations / your to-do list.**
- Visitors are identified by the `x-forwarded-for` header set by the hosting proxy (Vercel sets it). On a host that does not set it, all visitors would share one rate-limit bucket.
- `npm audit` reports 5 findings that need major-version upgrades: a PostCSS copy bundled inside Next.js and `deepmerge-ts` inside the Prisma command-line tool. Both only run at build/migration time on our own files, never on visitor input. Plan to move to newer Next.js / Prisma majors after launch.
- Turn on two-factor authentication on your hosting, database, Cloudinary and Resend accounts; they matter as much as the site itself.
- Rotate `AUTH_SECRET` and the API keys if they are ever exposed (changing `AUTH_SECRET` signs everyone out).

## Tests and QA
- `npm test`: unit tests for validation, upload checks, Cloudinary request signing, enquiry validation, email building, the Content-Security-Policy, password policy, input sanitising, start-up checks and SEO/structured-data builders. `npm run check` adds the type-check and lint.
- `qa/`: the browser-based end-to-end suites used to verify the project (more than 800 automated checks across public site, admin, enquiries, security attacks, SEO, accessibility with axe, responsive layouts and performance). See `qa/README.md` for how to run them and `docs/TESTING.md` for the full test matrix.

## Scripts
`dev` · `build` · `vercel-build` · `start` · `lint` · `typecheck` · `test` · `check` · `db:deploy` (apply migrations) · `db:migrate` (create a migration in development) · `db:seed` · `db:studio` · `admin:reset-password`

## Pages
`/` home · `/cars` inventory (search, filters, sorting, pagination, shareable URLs) · `/cars/[slug]` car page · `/about` · `/faq` · `/contact` · `/privacy` · `/terms` · `/sitemap.xml` · `/robots.txt` · `/api/health` · `/admin` (sign in at `/admin/login`)

## Notes
- Privacy and Terms pages and the About text are **draft templates**; the dealership must review them (ideally with a legal adviser) before launch.
- Prices display as INR (`src/lib/config.ts`: `CURRENCY`, `LOCALE`); confirm with the dealership.
- Business details (phone, WhatsApp, email, address, hours, social links) live in the database and are edited in the admin; only the site name and the Instagram fallback live in `src/lib/config.ts`.
- `npm audit` currently reports 5 findings that need major upgrades (PostCSS inside Next.js and `deepmerge-ts` inside the Prisma CLI). They affect only build/migration tooling, not visitors. Plan to move to the next Next.js / Prisma major versions after launch.
