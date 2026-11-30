# Charly's Corner Store: Project Brief

> Source of truth for _what_ we're building and _why_. Other docs go deeper on each area.
> Last updated: 2026-11-23

## 1. The business

|                    |                                                                                                                                                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Name**           | Charly's Corner Store Tees & Apparel (the current site's header reads "CHARLY'S CORNERSTORE T-SHIRTS")                                                                                                                                                                                            |
| **Location**       | Port St. Lucie, FL (Treasure Coast)                                                                                                                                                                                                                                                              |
| **What they do**   | Custom T-shirts, hats, hoodies, uniforms, and branded and promotional products, plus **business cards, flyers, stickers/decals, lanyards, and sublimated pillows** (confirmed 2026-11-23). The current meta description mentions DTF printing and embroidery.                                      |
| **Origin story**   | The founders wanted their own business for years. The idea came while walking their dog, **Charly**, in the park: they noticed that shirts with bold messages make people stop, read, and take a short break from daily stress. They sell shirts with humorous everyday captions and memes alongside custom work. |
| **Catchphrase**    | "Have a Ruffin awesome day" 🐾                                                                                                                                                                                                                                                                    |
| **Current domain** | charlyscornerstoreteesandapparel.com (Weebly). The owner owns the domain and will repoint it to the new host at cutover.                                                                                                                                                                          |
| **Contact**        | **Email: CHARLYSCORNERSTORE@GMAIL.COM** (only contact channel for now). Phone, address, hours, and socials are still TBD.                                                                                                                                                                        |
| **Blanks**         | **Gildan** is always stocked. Other brands aren't confirmed, but they'll print on any garment a customer brings in or requests.                                                                                                                                                                  |
| **Logo**           | Temporary logo at `Assets/Logo.png` (1536×1024 raster, neon diamond badge). Final vector is TBD. ⚠️ The wordmark reads "Tee's & **Apperal**", a misspelling of _Apparel_; fix it before production use.                                                                                          |

## 2. The goal

Replace the Weebly site with a **fully custom, fast, mobile-first website** that:

1. **Keeps every feature the current site has** (see `01-CURRENT-SITE-INVENTORY.md`; this is a hard requirement).
2. **Adds a best-in-class Build-Your-Own Mockup tool** (see `04-MOCKUP-BUILDER-SPEC.md`):
   - Garments: **T-shirt, baseball tee (raglan), hoodie, hat, polo, tank**
   - Custom garment color(s) plus upload of the customer's own design
   - **Email gate:** the customer must enter their email to receive the mockup **and a 15% off your 2nd order coupon** *(Changed 2026-11-26, Logan: the coupon is now emailed after the customer's first paid order, not with the mockup. See `02` decision log.)*
3. Looks unmistakably **Miami Vice / neon synthwave / cyberpunk** (see `03-DESIGN-SYSTEM.md`) while staying readable, accessible, and trustworthy enough to take orders.
4. Wins **local search** for "custom t-shirts Port St. Lucie" and nearby Treasure Coast terms (see `05-RESEARCH-DIGEST.md`).
5. Gives Charly's a real **lead and order pipeline**: every mockup, upload, and quote request lands somewhere the owner can act on.

## 3. Audiences

- **Locals and individuals:** gifts, events, family reunions, memorial shirts, funny tees, custom pillows.
- **Small businesses:** uniforms, polos, hats, banners, business cards, flyers, lanyards, stickers, koozies, promo items.
- **Teams, schools, and orgs:** bulk orders and fundraisers (memorial shirts already donate a percentage to families).

## 4. Success criteria (v1 launch)

- [ ] 100% feature parity checklist in `01-CURRENT-SITE-INVENTORY.md` ticked
- [ ] Mockup builder works on phone and desktop; the email gate delivers the mockup and a unique coupon to the inbox
- [ ] Owner receives a notification for every mockup lead, upload, and quote request
- [ ] Lighthouse: Performance ≥ 90 mobile, Accessibility ≥ 95, SEO 100
- [ ] LocalBusiness schema and Google Business Profile linked
- [ ] Domain cut over from Weebly with redirects for all old `.html` URLs

## 5. Out of scope for v1 (parking lot)

- Customer accounts and order history (we only need email-keyed records for the coupon)
- Full production-management backend (Printavo/DecoNetwork-style)
- Vehicle wraps, signage beyond banners
- "Ask Charly" AI chat assistant (the research files map components for it; strong v2 candidate)

## 6. Open questions for the owner

Track answers here. They block specific roadmap items. ✅ = answered, ◐ = partial, ☐ = open. **The owner fills them in on the shared doc ["Charly's Corner Store: website info to fill in"](https://claude.ai/artifact/XvaNUHcuprL5pwBFUX1Rhf) (2026-11-29)**; copy answers back here, then into `src/lib/site.ts` / `src/content/*`, and remove the matching `TODO(content)`. Numbers stay stable because code comments cite them (e.g. "Brief Q3").

**Contact & shop basics**

- **Q1.** ◐ Contact: **email CHARLYSCORNERSTORE@GMAIL.COM** ✅. Still open: phone, street address (or "by appointment" / a pickup spot), hours, socials (IG/FB/TikTok). Unlocks the header/footer/Contact details, the FAQ hours/address answers and the LocalBusiness JSON-LD.
- **Q15.** ☐ **Towns to target** in Google (e.g. Port St. Lucie, Stuart, Fort Pierce, Jensen Beach, Vero Beach). Unlocks the city landing pages (roadmap Phase 6).

**Pricing & ordering**

- **Q3.** ☐ Pricing rules for custom orders: per-garment base price, per-print-location upcharge, quantity breaks, rush fee. Also **confirm the old catalog prices** (`src/content/catalog.ts`) and price flyers, stickers, lanyards and pillows (not listed on the old site). Unlocks shop prices and, later, instant quotes.
- **Q7.** ☐ Turnaround times, rush, shipping vs local pickup (and shipping cost), minimum order quantities. Unlocks the hidden FAQ answers (`src/content/faq.ts`).
- **Q6.** ◐ Coupon: **one per email, 1-year expiry, $30 minimum** ✅; issued after the first paid order ✅ (2026-11-26). Still open: custom orders, shop items, or both? (Default assumption: both.)
- **Q2.** ◐ **Payments:** Square, his existing account ✅. Still needed: a Square developer app under his account (access token + location ID); Apple Pay / Google Pay / Cash App Pay turned on for online checkout.

**Blanks, colors & printing**

- **Q4.** ◐ Blanks: **Gildan is always stocked** ✅, and he prints on anything brought in or requested ✅. Still open: confirm the styles the builder assumes (Gildan 5000 tee, 5400 long sleeve, 42000/42400 performance, 18500 hoodie, 2200 tank, 8800 polo; Bella+Canvas 3200 baseball tee; Richardson 112 trucker hat), which colors/combos he stocks of each (or keep the full brand lists), and the polo/tank color lists.
- **Q5.** ✅ Polo and Tank stay in the builder.
- **Q12.** ☐ **Max print sizes** per location (assumed: Full Front/Back 12″ × 14″, hoodie front 12″ × 10″, Front Chest 10″ × 5″, Left Chest 4″ × 4″, sleeves 3.5″ wide, hat front 4″ × 2.25″). Can the press do bigger? (Logan: the print box feels small.)
- **Q13.** ☐ **Performance shirts:** may the site say "UV / sun protection"? Gildan lists no UPF rating for 42000/42400, so only if his blank has one. **Youth or women's cuts** wanted in the builder?
- **Q14.** ✅ Print methods: all in house (screen printing, DTF, DTG, embroidery, sublimation, heat-transfer vinyl).

**Photos, story & permissions**

- **Q8.** ◐ Temporary logo received ✅. Still open: a vector logo (and OK to fix "Apperal" → "Apparel"), photos of Charly the dog 🐶 and the shop, the owners' names and founding year for About. Logan supplies better past-work photos.
- **Q11.** ☐ OK to show client work (logos on past jobs) in the portfolio? Blocks launch of the `clientWork: true` items in `src/content/portfolio.ts`.
- **Q16.** ☐ OK to show customer **reviews** (e.g. from Google), and which ones? (Never invent testimonials.)
- **Q17.** ☐ Memorial shirt name: **"Omari Lewis" or "Omari Linzell Williams"?** The old site uses both (`src/content/catalog.ts`).

**Accounts (in the owner's name; Logan added as a helper)**

- **Q10.** ◐ **Hosting:** fine with a small monthly fee, owns his domain ✅. Still open: OK to open Render (about $13/month) with his email and card; who has the domain registrar login and where it's registered.
- **Q18.** ☐ The **Google account** for GA4 and Search Console (decision 2026-11-29 in `02`).

**Answered**

- **Q9.** ✅ One inbox for all notifications: CHARLYSCORNERSTORE@GMAIL.COM.
