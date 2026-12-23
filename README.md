# Neufin Energy Intelligence — Mobile MVP (demo)

A mobile-first web app where a commercial or industrial (C&I) business connects an electricity connection, authorises a credential exchange, gets an **Energy Readiness Pack** and a **transaction receipt**, and then uses three insight features: **bill reconciliation**, **multi-site analytics** and a **draft location-based Scope 2 estimate**.

> **Demo, not a live integration.** The India Energy Stack (IES) exchange runs against a **mock provider**. No utility, DigiLocker or IES service is contacted, and every figure is illustrative. Nothing in the UI or code claims otherwise.

---

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

Requires Node.js 20.9+ (tested on Node 22). No environment variables or secrets are needed.

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (Vitest) — calculations, validation, idempotency, mock provider |
| `npm run test:e2e` | Browser tests (Playwright) on a Pixel 7 and a 1280px desktop viewport. Builds must exist (`npm run build`); Playwright starts `next start` itself. Set `CHROME_PATH` if Chrome isn't at `/usr/bin/google-chrome`, or run `npx playwright install chromium` and set `CI=1`. |
| `npm run check` | lint + typecheck + unit tests + production build |
| `npm run preview:single` | Builds `preview/index.html`, a single-file version of the app (in-page router instead of Next.js routing) for hosts that serve one HTML file |

## Demo access

On a computer, the site opens as the app inside an **iPhone frame** (`/`), with a **Reset demo** button below the phone. Any page opened directly, such as `/home`, is moved into the frame at the same screen. On a phone (≤520px wide) the app fills the screen. Automated test browsers use the app directly; add `?frame=1` to `/` to force the frame.

There is no sign-in. Open the app and choose:

- **Get started** — type your own (fictional) details; or
- **Explore demo with sample details** — every form is pre-filled, so the golden flow takes about a minute.

Useful demo controls:

- **“Demo” outcome control** at the bottom of the *authority*, *credential* and *verification* steps (and the bill upload area). Pick a failure — not authorised, network error, credential unavailable/expired, invalid signature, unknown issuer, expired, connection mismatch, missing data, service down, upload fails — to see every error path. Transient errors (network, service down) succeed on retry.
- **Load sample portfolio** (Home, Connections, Profile, or Multi-site) adds two illustrative sites (Plant B on a 26th–25th billing cycle, Plant C with a missing September bill) plus sample October/November bills for your first site.
- **Reset demo** — below the phone frame, or in Profile — clears everything stored in the browser.
- **Add consumption from a bill** (for connections that can't be verified, e.g. Plant C) has a **Use a sample bill or meter document** button that attaches an illustrative document and fills in its units.

All data lives in the browser's `localStorage` (key `neufin-ies-demo`). Refreshing at any step resumes where you were.

## What's built

### Golden flow (Phase 1)

`/welcome → /onboarding/business → site → connection → authority → credential → consent → verification → energy-pack → /transactions/[id] → /home`

- Required-field validation with inline errors; Continue is disabled until the form is valid; back navigation and refresh keep entries.
- Connection numbers are **masked after saving** (`•••• 0098`). Only a salted hash is persisted, used for duplicate detection and for checking that a credential was issued for this connection.
- Unsupported utilities (anything except PVVNL) can be saved, but the app says plainly that a verified exchange isn't possible and offers the **manual document fallback** (customer-uploaded, unverified, never a transaction).
- Consent is never preselected; **Do not share** stops the exchange and Home shows a resume card instead of an empty dashboard.
- Verification checks signature, issuer, validity and connection match. A failed credential is never marked verified, and the pack route is guarded until verification passes.
- **Transactions are idempotent.** One transaction = one successful, customer-authorised exchange for one connection, one period and one purpose. The idempotency key is `connectionId|periodStart|periodEnd|purpose`; the receipt ID is derived from it. Retries, reloads and re-running the exchange reuse the same receipt.

### Insights — cost first (`/insights`)

Three live cards, each with a title, a short description and exactly one number, which is repeated as the headline of the screen it opens: extra amount billed (+₹15,832, Plant A), biggest site cost increase (+₹57,800, Plant C) and emissions change since the previous month (+6.9 tCO₂e). Load the sample portfolio to see all three.

**Expected bill (estimate).** Energy charges and duty × (recorded ÷ billed units) + fixed, demand and other charges as billed. Plant A: ₹3,74,200 × 49,800 ÷ 52,000 + ₹45,800 = ₹4,04,168 against ₹4,20,000 billed. Without charge lines the whole bill is scaled at its average rate. No tariff order is applied.

### Feature 1 — Bill reconciliation (`/insights/bill-reconciliation`)

Select site, connection and billing period; pick a sample bill or upload one (PDF/PNG/JPG/CSV, ≤10 MB). CSVs in the demo format are read automatically (download the sample from the upload tab); PDFs and images fall back to manual entry because extraction isn't available in the demo. The comparison shows billed vs recorded units, difference, variance, a tolerance gauge and the formula with the actual numbers:

`Variance % = (Billed − Recorded) ÷ Billed × 100` → (52,000 − 49,800) ÷ 52,000 × 100 = **4.2%**

Handled: unsupported file, file too large, failed upload (retry), unreadable bill, missing billed units (enter them to continue), billing/meter period mismatch (explicit acknowledgement required), no consumption record (blocked, never treated as zero), unusually large or negative variance, duplicate bill for the same connection and period. Every value is labelled with its source. Report: print/save as PDF, copy summary, CSV download.

### Feature 2 — Multi-site analytics (`/insights/multi-site`, `/insights/multi-site/[siteId]`)

Period selector (single months, Sep–Nov, Jun–Nov), biggest cost change, ranking by cost change against the previous month, cost-by-site bars, totals, needs-attention list and a site detail view with a 6-month trend. With the sample portfolio loaded, November reproduces the brief exactly: Plant A 52,000 kWh / ₹4.2 lakh / cost +₹30,000, Plant B 38,000 / ₹3.1 lakh / −₹9,700, Plant C 67,000 / ₹5.4 lakh / +₹57,800. Totals are shown as an explicit sum of the visible rows. With one site, no comparison is drawn.

### Feature 3 — Scope 2 (`/insights/scope-2`)

Period, consolidation approach and site boundary (must be confirmed before a report), coverage summary, emissions-factor card (illustrative 0.7 kgCO₂e/kWh **or** a published factor you enter with source and year), the formula with numbers, site breakdown and a draft report labelled **“Draft estimate — illustrative data”**. November with the sample portfolio: 157,000 kWh → **109.9 tCO₂e** (36.4 + 26.6 + 46.9). Location-based only; market-based is explicitly out of scope.

## Architecture

```
app/                      Next.js App Router (16.x)
  welcome/, onboarding/*  Golden flow (step guard redirects to the furthest reachable step)
  (app)/                  Shell with floating bottom nav (mobile) / side nav (desktop)
    home, insights/*, connections/*, profile, transactions/[transactionId]
components/               ui/ (button, field, card, status, dialog, toast…), charts/, layout/, onboarding/, reconciliation/, report/
lib/
  types.ts                Shared domain model (Business, Site, Connection, Credential, Consent, EnergyRecord, Transaction, Bill, EmissionsFactor)
  ies/                    IESProvider interface, MockIESProvider, provider factory
  calculations/           reconciliation, analytics, scope2, transactions (idempotency), periods, pack — pure, unit-tested
  data/                   fixtures (all illustrative), Zustand store persisted to localStorage, scoped selectors
  analytics/              track() with an allow-list sanitiser and pluggable sinks
  validation/             form validation, masking, reference hashing
tests/unit, tests/e2e     Vitest and Playwright
```

**Provenance on every record.** `EnergyRecord` and `BillRecord` carry `source` (`ies_verified` | `customer_uploaded` | `illustrative_demo`), `verificationStatus` and `simulated`. The UI derives its labels from those fields only: *IES-verified* (never used in the demo), *Illustrative · simulated check*, *Customer-uploaded*, *Illustrative demo data*, *Needs attention*.

**One data universe.** The golden flow's business, site, connection and records feed the Pack, Home and all three features. The sample portfolio adds sites to the same business through the same model.

**Consumption basis (assumption).** For portfolio analytics and Scope 2, each connection-month uses **billed units when a bill exists** for that month (so cost and kWh come from the same document), otherwise the **meter/credential record**. Every figure shows its basis, and month-on-month changes that mix bases are flagged. This is why Plant A reads 49,800 kWh (meter) until a November bill exists, then 52,000 kWh (billed), with the 4.2% gap surfaced in reconciliation.

### IES integration boundary

Screens only call `IESProvider` (`lib/ies/types.ts`):

```ts
checkAuthority(connection: ConnectionContext): Promise<AuthorityResult>
retrieveCredential(connection: ConnectionContext, type: CredentialType): Promise<CredentialResult>
verifyCredential(credential: CredentialResult, ctx: { expectedReferenceHash: string; now?: Date }): Promise<VerificationResult>
```

Deviation from the build spec: methods take a `ConnectionContext` (id, utility, reference hash, masked reference) instead of a bare `connectionId`, so the provider never reads app state, and verification receives the expected connection so mismatches are detectable. `MockIESProvider` is deterministic, signs credentials with a demo key so tampering is caught, always returns `simulated: true`, and never returns `verified` for an invalid, expired, mismatched or incomplete credential.

**To connect a real provider, Neufin needs:** approved IES/utility API documentation and the exact credential schemas (Consumer Energy Passport, Consumer Meter Digest fields and history depth); client credentials and a sandbox/test tenant; the approved consent journey (e.g. DigiLocker-mediated vs direct) with legal wording, duration, revocation and retention rules; trusted-issuer keys for signature verification; and the utility's permission to integrate. A `LiveIESProvider` should run behind server route handlers with secrets in Vercel environment variables, never in client code, and set `NEXT_PUBLIC_IES_PROVIDER` accordingly.

### Analytics

`track()` (`lib/analytics`) emits the 13 events in the spec. Properties pass an allow-list; values that look like emails or phone numbers are dropped. IDs are internal (`conn_…`), never consumer numbers. No analytics service is connected — add one with `addSink()`.

## Deploying to Vercel

The app is zero-config on Vercel (framework preset: Next.js, build `npm run build`, output `.next`). No environment variables are required; optionally set `NEXT_PUBLIC_IES_PROVIDER=mock`.

**Option A — Git import (recommended, gives preview deployments per branch/PR)**
1. Push this folder to a GitHub/GitLab/Bitbucket repository.
2. In Vercel: *Add New → Project → Import* the repository → *Deploy*.

**Option B — CLI**
```bash
npm i -g vercel
vercel login           # opens a browser to authenticate
vercel                 # creates a preview deployment
vercel --prod          # promotes to production
```

After deploying, test on a phone: complete the golden flow, refresh mid-flow, load the sample portfolio, and open each insight. Direct refreshes of every route work (dynamic routes render on demand; the rest are static).

## Assumptions and what's mocked

| Area | Status in this demo |
|---|---|
| IES authority, credential retrieval, verification | Mocked (`MockIESProvider`), clearly labelled simulated |
| Consumption values | Illustrative; the primary connection returns Jun–Nov 2026 monthly kWh ending at 49,800 |
| Bills, tariff and charge lines | Sample (illustrative) or customer-entered; IES is not assumed to supply bills |
| Bill extraction from PDF/images | Not implemented; CSV demo format is parsed, other files fall back to manual entry |
| Emissions factor | 0.7 kgCO₂e/kWh is illustrative, not official. Production should use a published grid factor (for India, typically the CEA CO₂ baseline database) for the right year |
| Reconciliation tolerance bands | ±2% tolerance, ±10% review threshold — to be agreed with Neufin operations |
| Multi-site alert threshold | Month-on-month rise above 10% |
| Consent wording, duration, retention | Placeholders pending legal review against IES requirements |
| Auth and storage | No sign-in; browser `localStorage` only. Durable multi-user storage would need a backend (e.g. Supabase) with access controls |
| Numbers | Indian digit grouping (1,57,000) and lakh for currency (toggle in Profile) |

## Security notes

- No real customer or electricity data in fixtures; all references start with `DEMO`.
- Full consumer numbers are not persisted (masked + salted hash only); email is masked in the UI and never sent to analytics.
- No secrets in the repo; `.env*` is git-ignored except `.env.example`.
- The demo has no authentication — do not describe it as production-grade.

See `docs/QA.md` for the test checklist and results.
