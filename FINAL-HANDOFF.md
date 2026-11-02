# Star Auto Deal — final handoff

The source project is prepared for local setup and deployment. The website cannot be made publicly live from the source ZIP alone: it still needs the dealership's database, domain, admin credentials, and (for production photo uploads and email notifications) provider credentials.

## 1. Before you start

Install **Node.js 20.9 or newer** and create a PostgreSQL database using Neon, Supabase, or a local PostgreSQL installation.

## 2. Windows setup (PowerShell)

Open PowerShell in this project folder and run:

```powershell
npm ci
Copy-Item .env.example .env
```

Open `.env` and fill in at least:

- `DATABASE_URL` — PostgreSQL connection string. For hosted databases, use the provider's connection string with `?sslmode=require`.
- `AUTH_SECRET` — generate a random secret (32+ characters). One option in PowerShell is:
  ```powershell
  [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
  ```
- `NEXT_PUBLIC_SITE_URL=http://localhost:3000` for local testing. Before production build/deployment, change it to the real HTTPS domain.
- `ADMIN_EMAIL` — the owner's admin email.
- `SEED_ADMIN_PASSWORD` — a unique passphrase of at least 12 characters.
- `SEED_ADMIN_NAME` — optional display name.

Do not share `.env`, commit it to Git, or send it in chat. It contains credentials.

## 3. Create the database and first admin

```powershell
npm run db:deploy
npm run db:seed
```

The seed creates the initial settings and admin. Fictional sample cars are **not** created unless you explicitly set `SEED_DEMO_CARS=true`. For a real dealership, leave it unset or set it to `false`.

Start the site:

```powershell
npm run dev
```

Open `http://localhost:3000`. Admin sign-in is at `http://localhost:3000/admin/login`.

## 4. Complete the real dealership details

Sign in to Admin and update:

1. Business name, address, map link and description.
2. Phone number, WhatsApp number and business email.
3. Opening hours and Instagram/social links.
4. Homepage headline and supporting text.
5. FAQs — remove or edit any answer that does not match the dealership's actual policy.
6. Add the real vehicles, prices, mileage, specifications and photographs.

Review the About, Privacy and Terms pages. They are templates and must be checked against the actual business and applicable legal requirements before public launch.

## 5. Production services required

- **Hosting:** deploy the repository to Vercel (or another supported Node.js host).
- **Database:** configure production `DATABASE_URL` and run `npm run db:deploy` (the Vercel build script already runs Prisma migrations).
- **Domain:** configure `NEXT_PUBLIC_SITE_URL` to the final HTTPS URL before building.
- **Photos:** configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` for production image uploads.
- **Email:** configure `EMAIL_API_KEY` and a verified `EMAIL_FROM` address for enquiry notifications. Without these, enquiries are still saved but notification emails are not sent.
- **Admin:** configure `ADMIN_EMAIL` and securely seed the first admin. Remove `SEED_ADMIN_PASSWORD` from the deployment environment after initial setup.

## 6. Verify before announcing the site

Run:

```powershell
npm run check
npm run build
```

Then test on desktop and mobile:

- Home, About, Cars, individual car, FAQ, Contact, Privacy and Terms pages.
- Search, filters, sorting, pagination and sold/reserved vehicle states.
- Enquiry submission, WhatsApp links and click-to-call links.
- Admin login, logout, password change, adding/editing/deleting cars and photo uploads.
- FAQ editing, business/contact settings and enquiry management.
- Email delivery after configuring Resend.
- Sitemap, robots file and health endpoint.

Do not announce the site as live until the production domain, database, real business details and real vehicle stock have been configured and these checks pass.

## Verification note for this handoff

The ZIP was inspected and the project structure, source files, Prisma schema/migrations, environment template and setup documentation are present. A clean dependency install and automated checks could not be completed in this execution environment because `npm ci` did not finish; therefore no successful build or deployment is claimed here. Run the verification commands above on the target computer after installing dependencies.
