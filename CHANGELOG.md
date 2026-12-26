# REZ Homes: change history
Property listings and advertising for Zambia. No investment product.

## v9.2 (26 Dec 2026): account rules on the preview
- Database rules (supabase/preview_account_rules.sql): signed-out visitors see listings and reviews; signed-in accounts change only what is theirs or what is about them; nobody can give themselves a role; ID details sit in private rows.
- The site reads what each account may see, and puts back anything the database refuses, with a short message.

## v9.1 (26 Dec 2026): photos online and email sign-up on the preview
- Photos picked on a phone (listings, profile photos, inspection photos) are uploaded to the `rez-photos` storage bucket and the record keeps the photo's web address.
- Email sign-up: Supabase emails a confirmation link that opens the preview signed in as a new tenant. Forgot password emails a link to choose a new password.
- Only the demo accounts and emails in the `rez_testers` table can read or change the shared rows on the preview.
- Before launch: set the Site URL and redirect address in Supabase, and connect an email sender (Supabase's own sender only reaches the project's team).

## v9 (23 Dec 2026): shared database on the preview
- The preview now keeps its data in one shared Supabase database (project "rez-homes"), one row per record in `rez_rows`.
  Every device and every demo account sees the same listings, applications and reviews. The live site still uses this browser only.
- New demo page (`preview/#/demo`): pick a profile (admin, tenant, landlord or agent), then sign in with its email and password.
  The first password typed for a demo profile becomes its password (Supabase Auth; set up by the `rez-demo-claim` function).
- Passwords never go into the rows. Only the four demo accounts can read or change rows.
- Files: `shared-db.js` (preview only), `supabase/preview_shared_rows.sql`, `supabase/functions/rez-demo-claim/`.

## Newcomer commands
```bash
# Open the site locally (no build step)
python3 -m http.server 8080
# then visit http://localhost:8080/

# Or open the file directly
open index.html   # macOS; on Linux use xdg-open

# Run the existing browser checks (from the sibling rez/ folder when present)
# node ../test/v4.js
```


- Plain HTML/CSS/JS, hosted on GitHub Pages. Open `index.html` to run it.
- **Data:** all data (accounts, listings, applications, saved trips, agents, tasks, notifications) lives in the browser's localStorage via `data.js` (`DB.*`). It's per-device and demo-only. To go live, re-implement `data.js` with the Supabase client (Auth, `listings`, `applications` and Storage for photos). The UI only talks to `DB`, so it doesn't need to change.
- **Google sign-in** is a mock (demo). Real Google OAuth will come with Supabase Auth.
- Maps: Leaflet + OpenStreetMap (vendored in `vendor/`). Directions open Google Maps.
- Photos: Unsplash (Unsplash License), see `img/CREDITS.md`.

## v3 (October 2026)
- `config.js`: `PAYMENTS_ENABLED=false`, `WHATSAPP_NUMBER` (placeholder), verification fee (K250, PROPOSED), plans (Starter K200 / Landlord K350 / Pro K1,000), boost (K100/week, K300/month). All prices are PROPOSED.
- Verification: Draft → Awaiting verification payment → Inspection scheduled → Verified / Rejected. Only Verified listings show the badge.
- Lifecycle: active, occupied (hidden, stays verified), expired (plan unpaid), reactivate (no re-inspection unless staff flagged it), tenant leaving soon (relist early).
- Landlord portal: plan, views/enquiries/applications, days listed, fee due, upgrade path, property care tips.
- Staff portal (`#/admin`, demo staff mode only): verification queue, all listings, payments, overdue, occupied follow-up.
- Payment buttons (MTN, Airtel, Card, Binance Pay) collect your details and show "We'll send payment details after you submit." Nothing is charged in-app.
- Types include Flat and Shop / Store; 3D / Street View + satellite links; "Recommended for you" and "Similar homes".
- Backend plan: `../supabase/` (additions to Solomon's group schema). Launch: `../launch_checklist.md`. Tests: `../test/v3.js`.

## v4 (17 October 2026)
- Verification **K500 per property per year** (PROPOSED). The badge lasts 365 days, then "Re-verification due": the badge comes off, the listing stays up, and the landlord can renew (K500), which creates a 'renewal' inspection task.
- **Boost weeks selector**: 1–12 weeks × K100 with a live total. "★ 1-month boost (5 weeks)" is the default and recommended option (a month is about 4.3 weeks). Bundle examples: Starter K200 + 5-week boost K500 = K700, Landlord K350 + 5-week boost K500 = K850. Shown on the home pricing section and in the landlord's Boost sheet.
- **Field agents** (`#/agent`): existing estate agents sign up (name, phone, NRC/ID placeholder, base town, areas, availability, agent agreement placeholder tick). They see a task feed of properties needing inspection, nearest first (from their base town or "Use my location"), accept a task with a visit date, submit a report (5-item checklist, recommendation, notes, photos), and earn a commission (PROPOSED K150) per approved report. Earnings show pending/paid (**mock**). Staff (`#/admin`) approve agents, offer tasks to an agent (dropdown sorted by distance), review reports (approve → Verified/Rejected, or send back with a note) and record mock payouts.
- **Tenant profile + application**: occupation (Student / Employed / Self-employed / Not working / Other), school or employer (optional), from town, Single / Couple / Family with adults and children, and "Have you already seen this property?". The landlord sees a clean applicant card.
- **Acceptance notifications**: not seen → "Your application was accepted. The landlord invites you to view the property" with the landlord's proposed date and time. Seen → "Accepted. First come, first served: confirm and pay to secure it" (pay button is a placeholder). In-app inbox (`#/inbox`, 🔔 badge). Email / SMS / WhatsApp versions live in `templates.js` and are previews only ("Delivery via email/SMS/WhatsApp at launch"). The landlord gets a WhatsApp click-to-chat link prefilled with the message.
- Browsing and Google Maps directions stay free with no account.
- `config.js`: `VERIFICATION_FEE: 500`, `VERIFICATION_PERIOD_DAYS: 365`, `BOOST {week:100, maxWeeks:12, recommendedWeeks:5}`, `AGENT_COMMISSION: 150`, `AGENT_AGREEMENT_VERSION`, `DELIVERY_ENABLED: false`, `PAYMENTS_ENABLED: false`.
- Tests: `../test/v4.js` (130 headless-Chrome checks covering the v3 and v4 flows). Backend: `../supabase/schema.sql` section H.

## v5 (17 October 2026)
- Badge text is just **"Verified"**.
- **Boost discount offer** (PROPOSED): "Apply for a discount" in the boost sheet. A random whole-kwacha % inside `BOOST_DISCOUNT_MIN_PCT`–`BOOST_DISCOUNT_MAX_PCT` (5–15), capped by `DEMAND_LEVEL` (placeholder `normal` → max 10%, `high` → off), never below `BOOST_PRICE_FLOOR_PER_WEEK` (K85). Shows the "was" price and is locked per listing for `BOOST_DISCOUNT_OFFER_HOURS` (24) in localStorage.
- **REZ Inspector portal** (`#/agent`): application with experience, optional licence and document uploads (metadata only), staff approve/reject, printable **REZ Certified Inspector** certificate (`#/cert/:id`, 1 year, "Not a professional licence"). Only approved inspectors with a valid certificate can take tasks. Reports carry photos, evidence documents and the inspector ID.
- Tests: `../test/v5.js` (mobile viewport), plus `v3.js` and `v4.js`. Backend: `../supabase/schema.sql` section I.

## Mobile listings-first (on top of v5)
- Mobile (≤759px): compact hero, search, listings lead; tall carousel kept for desktop only.
- Floating WhatsApp button hidden on mobile (Contact CTA remains); kept on desktop.
- Touch targets ≥44px; landlord listing actions stack full-width.
- Muted/green tokens darkened for WCAG AA contrast.
- Footer stays "Powered by VIDMΛR" (never "Vidmar Holdings").

## v6 — product UI (no seed listings)
- Seed SAMPLE listings removed. Empty states name the city when filtered (e.g. "No listings in Ndola yet").
- Badge text is **Verified** only. Footer stays Powered by VIDMΛR.
- Listing cards and detail use a swipeable photo carousel; home has a featured horizontal strip when featured listings exist.
- Accounts are tenants by default. Apply as landlord or agent from Account (ID, selfie, TPIN; landlords add ownership proof or email-documents option). Status: submitted → under review → approved/declined.
- List flow ends with **Pay for verification now** or **Verify later**. Payment methods: MTN, Airtel, Binance (USDT/ETH/BTC), PayPal. Copy: "We'll send payment details after you submit."
- Boost calculator: 1–5 weeks, 5 recommended, live totals and an off-recommendation note.
- Mobile bottom nav: glassy (backdrop-filter) with solid fallback.
- Agent info page (`#/agent-info`): ID, gear, handbook; commission varies — no amounts shown.

### v6.1
- Example listings restored (no sample/example tags on cards). Starter allows 10 photos.
- Boost calculator: 1–20 weeks (5 recommended), live package + boost estimate. Weekly boost rate K100.
- Test role accounts seeded for preview (credentials not shown in the UI).

## v7 (20 December 2026, preview branch `rez-roles-preview`, not live)
Built on the role-toggle branch (PR #2). Nothing here is on `main` or GitHub Pages.
- **Four roles.** Admin (staff portal, now titled REZ admin), tenant (everyone who signs up), landlord (houses, rooms, shops and other property) and agent. One account can hold landlord and agent at the same time; the text toggle on Account switches between them.
- **Sign-up.** Continue with Google, Continue with Apple (iCloud), or email. Email sign-ups confirm a 6-digit code before they can apply, save, list or inspect; browsing stays open. Google and Apple are still stand-ins until Supabase Auth. `EMAIL_CODE_ON_SCREEN` shows the code in the preview because email sending is off.
- **Sign-in page** explains REZ: the three goals from the launch proposal, the three ways to use an account, and the plan prices.
- **Becoming a landlord or agent:** apply (ID, selfie, TPIN, address; landlords add proof of ownership; agents add home town and experience) → admin approves or declines in **Role applications** → the person pays (landlord: first month of a plan; agent: `AGENT_KIT_FEE` for the reflector vest, REZ ID card and gear) → staff record the payment in Payments → the role switches on. Agents get their inspector certificate at that point. `PAYMENTS_ENABLED` is still false: paying only creates a reference.
- **Agent pay** = size base (`AGENT_PAY.size`, by property type via `SIZE_BY_TYPE`) + `perKm` for every km beyond `freeKm` (about a 20-minute walk) from the agent's home, capped at `maxTravel`. Agents see it on each task; it's locked in when they accept. Not shown publicly.
- **Provinces.** All ten provinces, with towns added for Southern (Choma), Eastern (Chipata), Muchinga (Chinsali), Luapula (Mansa), North-Western (Solwezi) and Western (Mongu). Home filters by province then town; cards and listings show the province.
- **Home on a laptop** now uses the full screen width. "Recommended for you" is a moving strip (left to right) that stops on hover or touch, can be dragged with the mouse, and opens a home on click; featured homes lead it. "All listings" follows with prices and a count, then "Why REZ".
- All new prices (`AGENT_KIT_FEE`, `AGENT_PAY`) are drafts in `config.js` until Shadrick confirms them.
- **Phones first (21 Dec).** Layout now starts from a phone and steps up: one column of listings on phones, two on small tablets (600px+), then as many as fit from 900px. On phones the home page runs search, the moving Recommended strip, all listings, then Why REZ, pricing, agents and contact. Province and town filters scroll sideways with thumb-sized chips. The sign-in page puts a short intro and the sign-in card first on phones, with the goals and roles below; on laptops the story sits left of the card. Bottom sheets (applications, payments) scroll inside the screen. One `--gut` gutter keeps the strip lined up at every width.
- **Separate pages, no in-page jumps (21 Dec).** Home shows the hero, browse-by-province, the Recommended strip, the 6 latest homes and Why REZ, with buttons that open their own pages: All homes with search and filters (`#/listings`, also from a province or "Search homes"), Plans (`#/pricing`), Contact (`#/contact`) and How agents work (`#/agent-info`). Search is in the phone bottom bar and the laptop top bar. A landlord's "+ Add listing" opens the form on its own with a back link instead of scrolling. Filters update the list without moving the page.
- **Sign-in buttons** use the official Google "G" and Apple marks.
- **Demo accounts (21 Dec).** One per role: admin@demo.rezhomes, tenant@demo.rezhomes, landlord@demo.rezhomes (with a verified house in Kitwe and a shop in Ndola awaiting inspection) and agent@demo.rezhomes (certified, based in Kitwe). On the sign-in page, "Try a demo account" opens each one. `DEMO_LOGINS` turns these buttons on; switch it off before launch. No password is stored unless `DEMO_PASSWORD` in `config.js` is filled in.
- **Database draft:** `supabase/schema_v7_draft.sql` (Supabase/Postgres): provinces and towns, profiles and roles, role applications, plans and settings, listings and photos, tenant applications, agents, certificates, inspection tasks and reports, agent pay (`agent_pay()`), payments, payouts, notifications, audit log, first-pass row level security and starting data. Checked on a local Postgres with a stand-in for Supabase Auth. Not applied to any real database.

## v8 (21 December 2026, preview branch `rez-roles-preview`, not live yet)
Moses's REZ DETAILS list, one home page, new tiles and the sign-in order.
- **One home page.** Everything from All homes now sits on Home: search bar (province, town, type, price range, budget slider), province chips that filter in place, the Recommended strip and every home with a live count. Home and All homes are gone from the top bar; the logo goes home. The phone bar is Home, Map, Saved, Account. Old `#/listings` links land on Home with the same province filter.
- **Listing tiles.** 4:3 photo with the Verified badge, then price first, the title, town and province, and three facts (type, deposit, upfront). A star rating shows only once a home has real ratings.
- **Sign-in.** Email and password come first, then Sign in, then Continue with Google and Continue with Apple. Passwords need at least 8 characters. Account has a Change password button.
- **Your details (`#/details`).** Full names, primary and secondary address, personal phone numbers (2 for landlords and agents, 1 or 2 for tenants), a WhatsApp number, 1 or 2 referees, NRC or passport number with photos of the front and back (file names only for now), the person's photo and a confirmed email. Needed before applying for a home and before becoming a landlord or agent; the role application reuses them.
- **Landlords.** Up to 10 photos on every plan. Rent is required; upfront months and deposit are optional. Listing type, amenity tick boxes (Borehole, Wi-Fi, Universal kitchen and more) plus others, and house rules entered one per line and shown on the listing. Each listing shows views and visits (directions opened plus viewings booked). Boarding houses have an occupant register (name, NRC, WhatsApp, at least 2 emergency contacts, every number different) that only the landlord and REZ can see. Optional agent referral code on the listing.
- **Agents.** Points replace kwacha amounts: inspection points by property size plus travel beyond the free walking distance, referral points when a referred listing passes inspection, and target points when REZ confirms a target. Admin sets all the numbers and what one point is worth. Referral codes: one unique code per new listing, with a QR code (`#/r/CODE`) the landlord scans. Targets tab with progress and Mark as done. Printable REZ ID card with a QR code that opens the certificate check (`#/agent-card`). QR codes use `vendor/qrcode.js` (qrcode-generator 1.4.4, MIT).
- **Admin.** People tab: search everyone, see details, lock and unlock accounts (locked people can't sign in), create accounts (the person claims it by signing up with the same email). Remove a listing with a reason (the landlord is told; it can be restored). Targets and points tab. Ratings tab: reply as REZ or hide a rating.
- **Data that sticks.** If a browser blocks storage, the site keeps working for that visit. The private Claude preview also loads `preview-sync.js`, which saves the preview's data online for the signed-in viewer so changes stay between visits and devices. The live site doesn't load it; everything there is still per device until the database is connected.

### Demo accounts
One per role. They're switched on only in the preview (`DEMO_LOGINS` is false on the live site).

| Role | Email |
|---|---|
| Admin | admin@demo.rezhomes |
| Tenant | tenant@demo.rezhomes |
| Landlord | landlord@demo.rezhomes |
| Agent | agent@demo.rezhomes |

To open one, go to the preview's **Demo accounts** page (`#demo`, also linked in the footer) and tap the role. No password is stored in this repository, because anyone can read it. To sign in with email and password as well, open the demo account and set a password under **Account > Change password**, or type one into `DEMO_PASSWORD` in `config.js` yourself.

### v8.1 (21 December 2026): one Home page, normal back button, type and layout
- **Home is back in the menu** as the one page with every home (top bar: Home, Map, Saved, Account; the phone bar is the same, with drawn icons instead of emoji).
- **Back and forward work like any website.** Every page is its own history entry. Back from a listing returns to the same spot on Home with the same filters; a new page opens at the top. The listing page's "← Back" link does the same.
- **Type and layout follow two public design skills:** [impeccable](https://github.com/pbakaus/impeccable) by Paul Bakaus (its craft floor, typeset and layout guides) and [Taste Skill 2.6](https://github.com/Leonxlnx/taste-skill). What that changed:
  - One font, Inter, now hosted with the site (`vendor/fonts`, SIL Open Font License) instead of loaded from Google, so it looks the same everywhere.
  - A fixed size scale about 1.2 apart: 16px body text, 15px secondary text, 13px labels, 18 / 22 / 28 / 32px headings. Prices use even-width figures. Headings and paragraphs wrap evenly.
  - No small uppercase labels above headings, no emoji used as icons, no see-through header or phone bar.
  - Home opens on the search and every home. The slideshow is gone, and the three "Why REZ" cards plus the three promo cards became one plain "How REZ works" list.
  - Listing tiles: flat with a thin border, price first, title, town, then type, deposit and upfront in one quiet line. Up to 4 per row on wide screens.

### v8.2 (21 December 2026): changes happen in place
- Tapping a gold star, pressing Save or sending a rating updates only that part of the page; the rest stays where it is. Stars light up in gold as you tap or hover and say what the number means (for example "4 of 5 · Very good").
- The page fades in only when you open a new page, never when something inside it changes (filters, tabs, stars, Save).
- Web preview: `tools/build_preview.py` builds this branch into a `preview/` folder for https://vidmarshdrck.github.io/rez-homes/preview/, with demo logins on and its own browser storage (`STORAGE_PREFIX`), so it never mixes with the live site.

### v8.3 (21 December 2026): slides, Search, listing gallery
- The sliding pictures are back at the top of Home, with the heading and a Search homes button on them. The search bar has a Search button that applies the filters and jumps to the results.
- Listing page: big photo with left and right arrows (swipe and arrow keys work too), a photo counter, and a row of every uploaded photo below it. The map sits right under the photos, and the summary sits beside them on wide screens. The other cards (what the landlord asks for, house rules, the landlord, ratings and history, amenities) flow into 1 to 3 columns so there are no big blank gaps.
- Web preview is now at https://vidmarshdrck.github.io/rez-homes/preview/ (built with tools/build_preview.py into main/preview/; the live pages at the root are unchanged).
