# Roadmap

> Phased plan. Each phase ends deployable. Check items off as PRs merge. One PR ≈ one checkbox where possible.

## Phase 0: Setup (day 1)

- [x] Create GitHub repo `violentwave/charlys-corner-store` (public for now, see `02` Decision Log); push starter files, `ScrapedData/`, `Assets/`
- [x] Scaffold Next.js 16.4 (App Router, TS strict, Tailwind v4, ESLint, pnpm), Prettier, Vitest, Playwright, design tokens, self-hosted fonts, placeholder home with logo
- [x] GitHub Actions CI: lint, typecheck, unit tests, build, then e2e
- [x] `opencode.json` + `AGENTS.md` so opencode loads the project rules
- [x] Local folder linked to the repo; opencode running
- [x] Global git identity on Logan's machine
- [x] pnpm on Logan's machine (see `07-WORKFLOW.md` → Local setup; corepack isn't bundled with his Node, use `npm i -g pnpm --prefix ~/.local`)
- [x] Claude GitHub App installed; CI green on `main`
- [ ] Hosting decided: **Render** (see `02` → Hosting and portability). Re-check Render pricing and Hobby workspace terms, then open the account **in the owner's name** (his email and card)
- [ ] `render.yaml` blueprint (Node web service + Postgres) and a Render service linked to the repo, auto-deploy from `main`; PR preview deploys if the plan includes them
- [ ] Branch protection on `main` (require CI to pass)
- [x] Send the owner the remaining open questions (Brief §6): shared fill-in doc, 2026-11-29
- [ ] Download all current-site images and copy (migration backup)
- [ ] Fix the logo typo ("Apperal" → "Apparel") and get a vector version

## Phase 1: Design foundation

- [x] `src/styles/tokens.css` from `03-DESIGN-SYSTEM.md`; Tailwind theme mapped to tokens (Phase 0)
- [x] Fonts self-hosted via `@fontsource` (Phase 0)
- [x] Layout: sticky neon nav (mobile drawer below 1024px), footer (NAP, socials, nav, "Have a Ruffin awesome day") (PR #2)
- [x] Primitives: Button, Card, Badge, Field, Input, Textarea, Select, Checkbox, Tabs, Dialog, Toast, CouponTicket — all done
- [x] `/styleguide` page showing every component
- [x] Hero component: horizon gradient, perspective grid, sun, palms (reduced-motion safe)

## Phase 2: Parity pages (static content first)

- [x] Foundation (Claude): content layer `src/content/` (catalog with legacy prices, services, about, portfolio), shared Zod schemas `src/lib/schemas.ts`, portfolio images in `public/portfolio/`, legacy `.html` 308 redirects, honest coming-soon pages for `/shop` `/design` `/upload`
- [x] Home: hero, services grid, featured products, builder CTA, how-it-works, use cases, past work, referral survey (prompt P2-1)
- [x] About + Contact: Charly story, contact form UI (prompt P2-2)
- [x] Business & Promo + Services: product/promo grid, portfolio gallery, quote form UI; screen print / DTF / embroidery / print & promo explainer (prompt P2-3)
- [x] FAQ + 404 page with Charly (prompt P2-4)

Forms in Phase 2 validate client-side with the shared schemas but do **not** send yet: submit shows an honest "online forms launch soon, email us" notice. Phase 3 wires them to the server.
Each page prompt is shipped by the agent (Ship section); Claude reviews every merged PR and fixes issues in a follow-up PR.

## Phase 3: Forms and backend

- [x] Foundation (Claude): Drizzle schema + SQL migrations in `db/` (leads, contact_messages, quotes, uploads, survey_responses, rate_limits); `src/lib/` db, storage (R2/MinIO/memory), email (Resend/console), Turnstile verify, Postgres rate limiting, artwork byte-sniffing, lead upsert; docker compose (Postgres + MinIO); CI Postgres service + real-DB tests
- [x] **File storage decided: Cloudflare R2** (Decision Log 2026-11-24)
- [x] Contact, About custom-order, and Home survey forms submit for real: server actions, Turnstile, rate limits, DB rows, owner notification + customer confirmation emails (prompt P3-1)
- [x] `/upload` (existing-order artwork) and quote form with artwork upload (prompt P3-2)
- [x] Owner can open uploaded files from the notification email (7-day signed links); longer-term admin view is v2

## Phase 4: Mockup builder (flagship)

- [x] Garment templates (asset decision) for T-shirt, Raglan, Hoodie, Hat, Polo, Tank
- [x] Garment config data (`src/lib/garments.ts`), unit-tested
- [x] Foundation (Claude): Konva decided + installed; `coupons` + `mockups` tables; `issueCoupon()`; `mockupPayloadSchema`; mockup rate limits
- [x] Recolor compositor in the builder (mask + multiply shading + screen highlight), unit-tested
- [x] Canvas: upload, transform, print areas, front/back, presets, undo/redo, keyboard
- [x] DPI warning; sizes/qty; notes
- [x] Email gate + `/api/mockups` + coupon issuance + customer and owner emails
- [x] Success screen, download, "request quote," restore-design deep link
- [x] Playwright e2e for the full flow; mobile QA
- [x] Builder embedded at the top of the home page (Logan, 2026-11-25)

## Phase 4.5: Accounts + builder v2 (Logan, 2026-11-25)

- [x] Foundation (Claude): `users`/`sessions`/`auth_tokens` tables; scrypt passwords; `/api/auth/*` (signup, verify, resend, login, logout, forgot, reset, me); `/api/account/mockups`; full Gildan color lists, server-enforced; `intent: "email" | "order"` on `/api/mockups`
- [x] Account pages: sign up, verify code, log in, forgot/reset password, "My designs" + order history (prompt P45-1)
- [x] Builder v2: cleaner UI + clear instructions, color strip, sign-in before upload, two paths (email mockup / order request), `/api/mockups` requires a verified account (prompt P45-2)

## Phase 4.6: Builder v3 (Logan, 2026-11-25)

- [x] Foundation (Claude): wider, more realistic sleeves (hoodie, baseball tee) + knit texture; Long Sleeve Tee; left/right sleeve views; WebP layers (18 MB → 2 MB); real combos for baseball tee + trucker hat; hoodie one color; per-side artwork on the wire, in the DB (migration 0003) and in the restore link
- [x] Builder UI: Continue-only garment step, combo strip polish, front-only uploads with "same image / different image" for back and sleeves, sleeve picker (prompt P46-1)

## Phase 4.7: Builder v4: layers, text, stretch/skew, pro controls (Logan, 2026-11-25)

- [x] Foundation (Claude): layer wire format (image + text), skew + free stretch, 8 self-hosted text fonts, text-only designs (migration 0004), owner email lists every layer, restore returns layers
- [x] Builder UI: layers panel, text tool, stretch/skew handles + sliders, cleaner professional controls layout (prompt P47-1)

## Phase 4.8: One-page site + simpler builder (Logan, 2026-11-26)

- [x] Hybrid one-page Home: builder (`#design`) and artwork upload (`#upload`) as the first two sections, followed by summary sections for business, past work, about and contact; sticky header tabs smooth-scroll to them (scroll-spy marks the active tab); `/design` and `/upload` 308-redirect to `/#design` / `/#upload` keeping the `?mockup=` restore links; Business, About and Contact stay full pages for SEO (prompt P48-1)
- [x] Simpler builder panel, same features: layers list only at 2+ layers, quick ink swatches + Custom, one action row (Center/Fit/Flip/Duplicate/Delete), printed-size line for every layer, outline/arch/spacing and size/rotate folded into session-remembering disclosures; notes moved above both send paths so they ride along with the email path too (prompt P48-2)

## Phase 4.9: Members v2 (Logan, 2026-11-26)

- [x] Foundation (Claude): delete a design (emailed mockup: row + files; order request: hidden, kept for the shop), download links, 30-day expiry dates in the list, delete account (orders kept, detached) (migration 0005)
- [x] Foundation (Claude): Google sign-in/sign-up (OIDC + PKCE, no SDK; links by verified email); 2FA (authenticator app or email code, 10 backup codes) at every sign-in incl. Google and password reset; security routes (set up, turn off, new backup codes, unlink Google) (migration 0006)
- [x] Members stay signed in: sliding 365-day sessions; 2FA only at sign-in after sign-out or a password reset/change (Logan)
- [x] Foundation (Claude): coupon wallet; order tracking (owner one-click signed links → customer email); account settings (name, marketing emails) + change password (signs out everywhere); re-send a mockup; order again; saved drafts (images under `mockups/drafts/`, 30-day rule); brand kit (logo under `brand/`, kept); saved sizes / team rosters (migration 0007)
- [x] UI (opencode): account tabs (My designs, Sizes & rosters, Settings, Security — hash-linked, Drafts and Brand kit to come), delete/remove buttons with 30-day warnings and Save links, sign-in screens with Google (when configured) and the 2FA code step incl. backup codes (prompt P49-1)
- [x] UI (opencode): the perks screens — the coupon wallet, the order-stage tracker (driven by the owner's one-click links), re-send, order again with saved size sets, the Sizes & rosters tab (editor + roster + fill-from-roster), Settings (name, marketing emails, change/set password that signs out everywhere) (prompt P49-2)
- [x] UI (opencode): saved drafts (Save draft in the builder footer with a name dialog + update / save-as-new; open via /?draft=<id>#design like the restore link; the Drafts tab with the 30-day image note, expiry warnings and delete) and the brand kit tab (inks, fonts, logo) with the builder leading from it — "Your colors", "Your fonts", "Add my logo" (prompt P49-3)

## Phase 4.10: Builder + site polish (Logan, 2026-11-26)

- [x] Print methods: all six listed, filtered by fabric/color/area, server-checked, shown in emails (Claude)
- [x] Performance Tee (Gildan 42000) + Performance Long Sleeve (Gildan 42400) in the builder, templates generated (Claude)
- [x] Header with one CTA + one menu at every size (visitor / member versions), footer with groups and back-to-top, no duplicate buttons (opencode, prompt P50-A)
- [x] Header + footer overhaul (P53-1): Grid Runner liquid-glass header/footer, `--header-h`, collapse-on-scroll, phone page row, glass utilities
- [x] Builder mobile layout: canvas stays in view, tools in a bottom sheet, fewer taps (Claude)
- [x] More realistic garments: fix sleeve views, better shading/texture on every template (Claude)
- [x] Order form (P52-1): new + existing orders, guests welcome, full width, with artwork upload (replaces the old uploader)
- [x] Cart + multi-design orders, backend (Claude): `orders` table (stage, price, payment per order), saved cart API (`/api/cart`), send the cart as one order, spreadsheet owner email + `order.csv`
- [x] Cart screens + studio restyle (opencode, prompt P52-2): Add to cart in the builder, `/cart`, header badge, multi-design order in My designs and on the pay page; visual shell from `docs/design/figma-studio/` (our templates, colors and canvas stay)
  - [x] Cart screens (P52-2a): Add to cart in step 4, `/cart` (sizes, notes, whole-cart send), header + menu badge, designs grouped by order in My designs; `?cart=` editing
  - [x] Studio restyle (P52-2b): hero band, glowing stepper + progress bar, dark panels, garment cards, tool tabs + upload zone, canvas toolbar, send cards, `/cart` empty + items; every Gildan colour and our Konva templates unchanged

## Phase 5: Shop and checkout (Square, decided 2026-11-26)

- [x] Payments provider decision: Square, hosted payment links (see `02` decision log)
- [x] Square foundation (Claude): env config, plain-fetch client, sandbox; quote → payment link from the owner's order email; webhook (signature-checked) → paid status + coupon unlock; tests against the sandbox
- [x] Saved cards (Claude): Web Payments SDK "Add a card" (consent), Cards API, pay with a saved card; remove card
- [x] Billing UI (opencode): Pay now in order tracking, guest pay page from the email, saved cards in Account, receipts ("Payment received" email + Square's receipt)
- [ ] Catalog import of the 9 current products + variants (Square catalog)
- [ ] `/shop` grid (hover image swap), product pages, cart, checkout
- [ ] Memorial/fundraiser collection with donation note
- [x] Order webhook → `orders` table → unlock 2nd-order coupon → "your 15% is unlocked" email (custom orders; `markOrderPaid`)
- [ ] Coupon redemption and enforcement (rules already in `src/lib/coupons.ts`): done for custom orders (`priceOrder` applies it, redeemed when paid); shop checkout still to do

## Phase 6: SEO, analytics, launch

- [x] Metadata, OG images, sitemap, robots, JSON-LD (LocalBusiness, FAQ, Breadcrumb; Product waits for the shop)
- [ ] City/service landing pages (Brief §2.4)
- [x] Analytics: GA4 behind our own cookie banner (Consent Mode v2, decision 2026-11-29) + builder funnel events; Search Console still open (DNS/owner work)
- [ ] Accessibility audit (axe + manual keyboard pass); Lighthouse targets
- [ ] R2 lifecycle rule on the production bucket ("delete-mockups-30-days"): delete objects under `mockups/` after 30 days (`src/lib/retention.ts`); nothing on `orders/`, `uploads/`, `quotes/`
- [ ] R2 bucket CORS: allow `GET` from the site origin (the /design restore link fetches the original artwork from a signed R2 URL in the browser); MinIO allows it locally by default
- [ ] Backups: confirm Render Postgres backup/retention on our plan; add a scheduled `pg_dump` to the bucket if it isn't enough
- [ ] Owner walkthrough and content sign-off
- [ ] DNS cutover from Weebly: owner adds Render's DNS records at his registrar (lower TTL a day before); 301 redirects for old `.html` URLs; verify forms in production

## v2 backlog

"Ask Charly" AI chat · team/fundraiser online stores · reviews integration · sticker/DTF gang-sheet builder · admin dashboard for leads/mockups · Konami easter egg 🌴
