# QA checklist and results

Run on 20 Dec 2026 against a production build (`next build` + `next start`), Chrome 158, in two viewports: **mobile** (Pixel 7, 412×915, touch) and **desktop** (1280×860).

| Check | Result |
|---|---|
| `npm run lint` | Pass, 0 warnings |
| `npm run typecheck` | Pass |
| `npm test` (Vitest) | 37 / 37 pass |
| `npm run build` | Pass — 22 static routes, 3 dynamic (rendered on demand) |
| `npm run test:e2e` (Playwright) | 21 scenarios across 2 viewports = 41 pass (the iPhone-frame test runs on desktop only) |
| Vercel deployment | **Not done from the build environment** — no Vercel account access. See README → *Deploying to Vercel* |

## Automated coverage

### Golden flow (`tests/e2e/golden-flow.spec.ts`)
- [x] Successful onboarding typed by hand: required fields, inline email error, Continue disabled until valid
- [x] Back navigation keeps entries on business and site steps
- [x] Consumer number is masked after saving; the full number isn't rendered
- [x] Consent is not preselected; Allow sharing disabled until the box is ticked
- [x] Energy Readiness Pack shows 49,800 kWh for November 2026, provenance label and the missing-bill limitation
- [x] Receipt shows business, site, simulated status; Home shows the energy overview and the “compare sites” prompt (no fake comparison)
- [x] Declined consent stops the exchange; Home shows a resume card, not an empty dashboard; consent can be given later
- [x] Credential retrieval network error → Try again succeeds without losing data
- [x] Expired credential at retrieval offers the manual fallback
- [x] Invalid signature and connection mismatch are never marked verified; the pack route redirects while verification has failed
- [x] Verification service outage → Try again succeeds
- [x] Failed authority check → retry succeeds
- [x] Refresh at consent, verification and pack keeps progress; jumping ahead redirects to the furthest reachable step; `/` sends a completed user to Home
- [x] Reloading the pack and re-running the whole exchange reuse the same receipt — exactly 1 transaction
- [x] Unsupported utility is saved honestly; manual fallback rejects unsupported files, requires a document, saves as customer-uploaded; 0 transactions
- [x] A site and connection added later run their own exchange → 2 transactions; duplicate consumer number rejected; consent revocation works
- [x] Home, Insights, Connections, Profile have no sideways scrolling

- [x] Plant C saves consumption from a sample bill document (customer-uploaded)
- [x] On desktop the app runs inside the iPhone frame; the Reset demo button outside the phone clears all data and restarts at Welcome

### Bill reconciliation (`tests/e2e/bill-reconciliation.spec.ts`)
- [x] Sample bill: 52,000 billed vs 49,800 recorded → +2,200 kWh, +4.2%, formula visible, exceptions, charge breakdown, provenance labels
- [x] Report dialog with print, copy and CSV actions
- [x] Duplicate bill for the same connection and period is refused, with a link to the existing bill
- [x] Billing/meter period mismatch needs explicit acknowledgement before comparing
- [x] Bill with no meter record is blocked (not treated as zero)
- [x] Matching October bill is within tolerance
- [x] Missing billed units block the comparison until entered; the entered value is labelled customer-uploaded; unusually large variance flagged
- [x] Unsupported file type, failed upload with retry, CSV read and preview, unreadable CSV falls back to manual entry

### Multi-site and Scope 2 (`tests/e2e/multi-site-and-scope2.spec.ts`)
- [x] One-site portfolio shows no comparison; sample portfolio loads Plants B and C
- [x] November totals 1,57,000 kWh and ₹12.7 lakh; explicit sum of site rows; ranking by cost change C > A > B; +₹57,800, +₹30,000, −₹9,700
- [x] Insights cards show +₹15,832, +₹57,800 and +6.9 tCO₂e, and each matches the headline of the screen it opens
- [x] Off-cycle billing and rising-consumption alerts; site detail with monthly records and billing-cycle chip
- [x] Period selector updates the URL and values; missing site data and missing months are shown
- [x] Scope 2 November: 109.9 tCO₂e = 46.9 + 36.4 + 26.6; formula and illustrative factor visible; report disabled until the boundary is confirmed; report labelled “Draft estimate — illustrative data”
- [x] Missing factor state; a published factor (0.72) recalculates to 113.04 t; missing months flagged; excluding a site changes coverage

### Unit tests (`tests/unit`)
- Reconciliation formula, bands, blocked/acknowledgement states, duplicates, CSV parser
- Scope 2 formula, table reproduction, missing data excluded (not zero), rounding so sites always sum to the total
- Multi-site totals, billed-vs-metered precedence, MoM, missing months, range periods
- Transaction idempotency (retry, new period, new connection, unverified, no consent)
- Mock provider: determinism, each verification failure, tamper detection, transient retries, unsupported utility, authority outcomes
- Validation, masking, duplicate detection, analytics allow-list

## Manual checks done
- Screens reviewed at 390px and 1280px against the reference image: white cards on a light canvas, single blue accent, floating pill navigation, highlighted-bar charts.
- Charts all carry a title, unit and period, plus a screen-reader text summary.
- Status is never shown by colour alone (each chip has text and an icon).

## Not covered / known limitations
- No real IES, DigiLocker or utility integration (by design).
- No PDF/image bill extraction; no real authentication; data is per-browser.
- Print and download need a normal browser tab (some embedded previews block them).
