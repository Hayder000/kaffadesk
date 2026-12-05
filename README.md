# كفّة ديسك | KaffaDesk

**Bilingual (Arabic-first RTL & English LTR) invoicing and cash-flow dashboard for small businesses in Jordan — static SPA with role-based access, 3-decimal JOD accounting, and color-blind-safe analytics.**

> **Live Demo:** https://kaffadesk.pages.dev  
> **Repository:** https://github.com/Hayder000/kaffadesk  
> **Demo Mode Notice:** **KaffaDesk (`كفّة ديسك`)** is a fictional SaaS demonstration. The sample business (**Nabd Technical Supplies LLC / شركة نبض للتوريدات التقنية**), 40 customers, 150 invoices, 96 expense records, tax numbers, and `+962 70 000 xxxx` phone numbers are synthetic local data stored in `localStorage`. No real billing, tax filing, or payment processing occurs.

---

## Screenshots

| Arabic RTL Dashboard (Light) | English LTR Dashboard (Dark) |
|---|---|
| ![Arabic RTL Dashboard](docs/screenshots/dashboard-ar-desktop.png) | ![English Dark Dashboard](docs/screenshots/dashboard-en-dark-desktop.png) |

| Arabic Invoices Ledger | Mobile RTL Dashboard (390 px) |
|---|---|
| ![Arabic Invoices Table](docs/screenshots/invoices-ar-desktop.png) | ![Mobile RTL Dashboard](docs/screenshots/dashboard-ar-mobile.png) |

---

## Key Features

- **Bilingual Arabic (Default, RTL) & English (LTR):** Runtime locale switching via `react-i18next` preserving current routes and URL parameters, logical CSS properties throughout, `<bdi dir="ltr">` number/code isolation, and `Intl.NumberFormat` with `numberingSystem: 'latn'` and 3-decimal **JOD** (`fils`-exact integer arithmetic). _(Arabic UI copy is marked as needing native review before production use.)_
- **Role-Based Access Control (Mock Auth):** Sign in with visible demo credentials or 1-click role switching (`Owner`, `Accountant`, `Viewer`):
  - **Owner:** Full access to invoices, customers, reports, company/tax settings, and demo reset.
  - **Accountant:** Create/edit/collect invoices and manage customers; company tax and notification settings locked.
  - **Viewer:** Strictly read-only access across all screens.
- **Dashboard & Cash-Flow Analytics:** Date-range selector (`30d`, `90d`, `6m`, `12m`), 4 KPI cards with Recharts sparklines (Collected Revenue, Outstanding Receivables, Overdue Balance, Average Days to Pay), Revenue vs. Expenses combo chart, Receivables Aging breakdown, and Recent Activity feed.
- **Deliberate RTL & Color-Blind-Safe Charts:** Light and dark shared token system using Okabe-Ito-derived high-contrast hues paired with diagonal hatching and dashed strokes; chronological and horizontal bar axes mirror programmatically in Arabic (`reversed` + `orientation="right"`) while keeping Recharts SVG measurement coordinates stable.
- **Server-Style Invoices Table:** Powered by TanStack Table with URL-synchronized sorting, search, status tabs, customer filter, date range, pagination, column visibility toggle, row selection with optimistic bulk actions, and UTF-8 BOM CSV export.
- **Invoice Editor, Optimistic Undo & Print View:** Line-item form with `react-hook-form` + `zod`, live JOD subtotal/tax/total computation, optimistic mutations with Sonner Undo toast rollback, WhatsApp follow-up links, and a dedicated `@media print` bilingual tax invoice layout.
- **Customers & Reports:** Directory and detail views for 40 Jordanian SMEs with live receivable balances; monthly/quarterly Reports with expense-category breakdowns, invoice status distribution, top customers, and CSV/print export.
- **Command Palette & Resilience:** Global `Ctrl+K` / `Cmd+K` command palette (`cmdk`), loading skeletons, empty states, and retryable error states testable on demand via the **Simulate API network errors** toggle in Settings.
- **Mobile-First Ergonomics:** Safe-area bottom navigation bar + slide-over drawer, card lists under `768 px`, sticky first column on tablet tables, `>= 16 px` mobile inputs, and `>= 44 px` coarse-pointer tap targets.

---

## Tech Stack

- **Framework & Build:** Vite, React 19, TypeScript (`strict: true`)
- **Routing & State:** TanStack Router (code-split routes + Zod search params), TanStack Query (optimistic updates + rollback), Zustand (session/theme/simulation state)
- **Tables & Forms:** TanStack Table v8, `react-hook-form`, `zod`
- **Styling & UI:** Tailwind CSS v4, Radix UI / shadcn-style primitives, `cmdk`, `sonner`, `lucide-react`
- **Charts & i18n:** Recharts (lazy-loaded chunks), `i18next` + `react-i18next`
- **Fonts:** Self-hosted `Inter`, `Noto Sans Arabic`, and `JetBrains Mono` via `@fontsource`
- **Testing:** Playwright (`Mobile Safari`, `Mobile Safari small`, `Mobile Chrome`, `Desktop Chrome`)

---

## Demo Credentials

| Role | Email | Password | Capabilities |
|---|---|---|---|
| **Owner** | `owner@nabd-demo.jo` | `KaffaDemo2026` | Full access including company & tax settings |
| **Accountant** | `accountant@nabd-demo.jo` | `KaffaDemo2026` | Invoices, payments, customers & reports (settings locked) |
| **Viewer** | `viewer@nabd-demo.jo` | `KaffaDemo2026` | Read-only overview across all modules |

---

## Running Locally

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Run code quality checks
pnpm lint
pnpm typecheck

# Build static bundle into dist/
pnpm build

# Serve static build locally with SPA fallback
pnpm exec serve -s dist -l 4173

# Run Playwright E2E and mobile checks
pnpm exec playwright test
```

---

## Static Hosting ($0 Tier)

`pnpm build` outputs a static SPA bundle to `dist/` alongside `public/_headers` (omitting `404.html` so Cloudflare Pages serves `/index.html` automatically for SPA deep links such as `/invoices/inv-0042` or `/customers/cust-005`).

## Credits

- Built and designed by **Hayderov** (**المصمم و المطور: حيدروف**)
- Custom SVG logo mark and UI icons via `lucide-react`
- Self-hosted open-source fonts: `Inter`, `Noto Sans Arabic`, `JetBrains Mono`
