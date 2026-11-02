# QA suites (browser end-to-end)

These are the suites that were run to verify the project. They drive a real Chromium browser (Playwright, Python) against the running site and a real PostgreSQL database, and use two tiny mock servers so Cloudinary and Resend behaviour can be tested without real accounts.

They are **reference QA tooling, copied verbatim from the verified run**, not part of the website. Paths and database credentials near the top of each file reflect the environment they were developed in (Linux, scratch files in `/tmp`, a local PostgreSQL user `sad`). `e2e_common.py` reads `QA_BASE`, `QA_PGHOST`, `QA_PGUSER`, `QA_PGDATABASE`, `QA_PGPASSWORD` to point at your own setup; adjust the remaining constants if your layout differs.

## One-time setup
```bash
pip install playwright pillow && playwright install chromium
sudo apt-get install -y postgresql-client           # psql, used to inspect and prepare data
mkdir -p /tmp/axe && (cd /tmp/axe && npm i axe-core) # accessibility engine used by e2e_a11y.py
python3 qa/make_fixtures.py                          # sample photos + hostile files in /tmp/fx
```
Use a **throw-away database** (the suites delete and insert rows). Create it from the shipped migration (`npm run db:deploy`), seed it with `ADMIN_EMAIL=admin@test.local SEED_ADMIN_PASSWORD='a-long-test-password-1' npm run db:seed`, then start the app.

## What each suite needs
| Suite | Run against | Notes |
|---|---|---|
| `e2e_auth.py` | production build (`npm run build && npm start`) | login, sessions, cookies, unauthorised access |
| `e2e_sec.py` | production build | headers, CSP, forged cross-site requests, brute force, injections, error leakage, database outage (it stops/starts PostgreSQL, so run it only on a disposable local server) |
| `e2e_seo.py`, `e2e_a11y.py`, `e2e_resp.py` | production build built with `NEXT_PUBLIC_SITE_URL=https://www.stardeal.example`; first run `python3 qa/seo_prep.py` | SEO tags and structured data, axe accessibility audits, responsive layouts, performance budgets, query counts (`resp` needs PostgreSQL superuser to log statements) |
| `e2e_enq.py email` / `noemail` | production build with / without `EMAIL_*` set and `node qa/mock_resend.mjs` running (port 8097, `EMAIL_API_BASE_URL=http://127.0.0.1:8097`) | enquiry forms, spam traps, rate limits, email content |
| `e2e_prod.py unconfigured` / `cloudinary` | production build without / with `CLOUDINARY_*` and `node qa/mock_cloudinary.mjs` (port 8098, `CLOUDINARY_API_BASE_URL=http://127.0.0.1:8098`) | production storage behaviour |
| `e2e_cars.py`, `e2e_settings.py`, `e2e_public.py`, `e2e_ops.py` | development server (`npm run dev`, local photo storage); first run `python3 qa/public_prep.py` for `e2e_public.py` | car/photo management, settings, public inventory, password-reset tool |

Each script prints one `PASS`/`FAIL` line per check and a final count. Run them one at a time; several reset shared rows (rate-limit counters, sessions, enquiries).
