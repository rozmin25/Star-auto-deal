# Test matrix

How every item on the project's testing checklist was verified, and by which suite. Suites live in `qa/` (browser end-to-end, see `qa/README.md`) and `tests/` (unit tests, `npm test`). Counts are the number of automated checks in the final verified run.

## Suites
| Suite | Checks | Run against | Covers |
|---|---|---|---|
| `tests/*.test.ts` (unit) | 46 | Node | validation rules, upload content checks, Cloudinary signing, enquiry rules, email building, CSP, password policy, sanitising, start-up checks, SEO builders |
| `qa/e2e_public.py` | 84 | dev server | home, navigation, search, filters, sorting, pagination, shareable URLs, car pages, gallery, contact page |
| `qa/e2e_faq.py` | 66 | production build | FAQ page and accordion, admin FAQ editing (add, edit, hide, reorder, delete), hostile text, actions without a session, the light theme (computed colours), logo proportions and the icons / share image |
| `qa/e2e_cars.py` | 64 | dev server | admin car CRUD, photos (upload, reorder, main, delete), sold/available/featured, hostile uploads, cross-origin upload, actions without a session, staff role |
| `qa/e2e_settings.py` | 51 | dev server | all settings pages and their effect on the public site, enquiry management, password change, demo-car removal, admin on phones |
| `qa/e2e_ops.py` | 10 | dev server | admin password-reset command, including lockout |
| `qa/e2e_auth.py` | 36 | production build | sign-in/out, sessions, cookies, unauthorised access |
| `qa/e2e_enq.py` | 50 (email) + 34 (no email) | production build | contact / enquiry / callback forms, spam traps, rate limits, emails, outage handling |
| `qa/e2e_sec.py` | 97 | production build | headers, CSP, forged cross-site requests, brute force, sessions, password rules, injections, mass assignment, file exposure, error leakage, database outage |
| `qa/e2e_seo.py` | 99 | production build | titles, descriptions, canonical URLs, share tags, structured data, robots, sitemap, share image |
| `qa/e2e_a11y.py` | 69 | production build | axe WCAG 2.2 AA audits (public + admin, desktop + phone), keyboard use, reduced motion, 320 px reflow |
| `qa/e2e_resp.py` | 57 | production build | six screen sizes, phone filters and contact bar, touch targets, Core Web Vitals, JavaScript budgets, caching, query counts |
| `qa/e2e_prod.py` | 5 (unconfigured) + 11 (Cloudinary mock) | production build | photo storage behaviour in production |

## Public website
| Item | Suite and what is asserted |
|---|---|
| Homepage | `e2e_public` sections, featured cars, FAQ section, CTA, footer; `e2e_seo` metadata |
| FAQs | `e2e_faq` page, accordion (mouse and keyboard), structured data, home section, admin management, empty state |
| Light theme and logo | `e2e_faq` computed colours on every main page and the admin, logo size and centring from 320 to 768 px, icons; `e2e_a11y` (axe) checks text contrast everywhere |
| Navigation | `e2e_public` every header link, logo, WhatsApp button, phone hamburger menu |
| Inventory | `e2e_public` counts, empty state, URL state; `e2e_resp` query counts do not grow with stock |
| Search | `e2e_public` make, model, upper case, two words, keywords, colour, location, no match |
| Filters | `e2e_public` 18 filter combinations with exact counts, form state, reset, garbage values |
| Sorting | `e2e_public` price both ways, newest/oldest year, recently added, with filters |
| Pagination | `e2e_public` 12 per page, no duplicates, filters kept, out-of-range page redirects |
| Car details | `e2e_public` all 15 specifications, features, description, badges for available/reserved/sold, 404 |
| Image gallery | `e2e_public` thumbnails, arrows, counter, full-screen viewer, keyboard; `e2e_a11y` focus handling |
| Contact form | `e2e_enq` validation, honeypot, timing, links, rate limits, storage, email; `e2e_sec` injection |
| Enquiry form | `e2e_enq` car attached automatically, tampered id rejected, callback variant |
| WhatsApp | `e2e_public` / `e2e_enq` links use the settings number and a pre-filled message |
| Call button | `e2e_public` `tel:` link; `e2e_resp` phone contact bar |
| Mobile responsiveness | `e2e_resp` 360 to 1920 px, no horizontal scroll, 44 px touch targets; `e2e_a11y` 320 px reflow |

## Admin
| Item | Suite and what is asserted |
|---|---|
| Login / Logout | `e2e_auth` valid and invalid sign-in, cookie flags, logout deletes the session |
| Unauthorised access protection | `e2e_auth`, `e2e_cars`, `e2e_sec` pages, API and actions all refused without a session |
| Add car / Edit car | `e2e_cars` validation errors, slugs, duplicate stock id, price/spec/feature edits visible publicly |
| Delete car | `e2e_cars` (and `e2e_prod`: photos removed from Cloudinary too) |
| Upload / reorder images | `e2e_cars` order, main photo, delete promotes next, 20-photo limit; browser-side resizing |
| Mark sold / available, Featured | `e2e_cars` effect on list, home page, sitemap, "show sold" setting |
| Enquiry management | `e2e_settings` list, filters, status changes, dashboard counts, hostile text |
| Settings management | `e2e_settings` contact, business, social, hours, homepage; `https`-only links |
| Password change | `e2e_settings`, `e2e_sec` wrong current, mismatch, weak, rate limit, other devices signed out |

## Security
| Item | Suite and what is asserted |
|---|---|
| Invalid login | `e2e_auth` / `e2e_sec` same message for wrong password and unknown email, lockout after 5 tries |
| Unauthorised API requests | `e2e_auth`, `e2e_cars` upload endpoint without session / wrong origin / unknown car |
| Invalid form input | every form suite; `tests/*.test.ts` |
| Malicious input | `e2e_sec` 110 injection requests, stored XSS in admin and email, JSON-LD break-out, NUL bytes, mass assignment |
| Rate limiting | `e2e_enq` (forms), `e2e_sec` (sign-in, password change), unit-tested keys are hashed |
| File upload validation | `e2e_cars` PHP-as-JPG, SVG, GIF, mismatched type, 5 MB, traversal filename; `tests/images.test.ts` |
| Session security | `e2e_auth` / `e2e_sec` hashed tokens, idle and absolute expiry, new token each sign-in, forged cookie, forged cross-site POST |

## Not verifiable in the build environment (please check on the live site)
- **Real Cloudinary and Resend accounts.** Both were tested against mock servers that verify request signatures and formats; the Cloudinary signature algorithm matches Cloudinary's documented worked example. Upload one real photo and send one real enquiry after deploying.
- **`prisma migrate deploy` bookkeeping.** The committed migration is Prisma's own generated SQL and was applied cleanly to empty databases, but the migrate command itself could not run in the build sandbox. Run `npm run db:deploy` once against your database.
- **Real devices and in-app browsers.** Layouts were tested in Chromium at many sizes with touch emulation. Open the live site on a real iPhone and Android phone, and from an Instagram link (in-app browser).
- **Live performance scores.** Lighthouse (simulated phone) scored the home page Performance 98, Accessibility 100, SEO 100, Best Practices 92 in the build environment; the Best Practices gap came from test-only artefacts there. Re-run Lighthouse or PageSpeed Insights on the live URL.
- **Load.** Tests ran on one shared CPU. They proved correctness and found timing sensitivity only in the test scripts (longer waits were added), not the site, but no real load test with many simultaneous visitors was run.
