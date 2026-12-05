# Project Plan: KaffaDesk (`كفّة ديسك`) — Bilingual Invoicing & Cash-Flow SaaS Demo

> **Portfolio Demo Notice:** **KaffaDesk (`كفّة ديسك`)** is a completely invented SaaS product built as a client-facing portfolio demonstration for small businesses in Jordan. The sample tenant company (**Nabd Technical Supplies LLC / شركة نبض للتوريدات التقنية**), all 40 customer companies, invoices, expenses, tax numbers, emails, and `+962 70 000 xxxx` phone numbers are synthetic demo data.

---

## 1. Goal and Client Persona

- **Goal:** Build a calm, dense, tool-like bilingual (**Arabic default**, **English secondary**) invoicing and cash-flow management SPA (**KaffaDesk / كفّة ديسك**) tailored to Jordanian SMEs, featuring full RTL/LTR parity, strict 3-decimal JOD accounting math, role-based access control, URL-synchronized server-style tables, optimistic mutations with undo, color-blind-safe light/dark themes, and $0 static deployment.
- **Primary Client Personas:**
  1. **SME Owner / Managing Partner (Arabic-first on desktop & iPhone):** Checks monthly cash inflows vs. outflows, tracks overdue customer balances in JOD, approves or creates invoices, switches company tax settings, and follows up with late accounts via WhatsApp (`wa.me`).
  2. **In-House or Outsourced Accountant (Bilingual desktop & tablet):** Searches/filters 150+ invoices by status, customer, or date range, manages line items and 16% Jordan GST calculations, records payments with optimistic feedback, exports UTF-8 CSV reports for reconciliation, and prints bilingual tax invoices.
  3. **Auditor / Operations Viewer (Read-only):** Inspects aging buckets, customer ledgers, and quarterly P&L reports without write access to invoices or company configuration.
  4. **Portfolio Evaluator / Prospective SaaS Client:** Tests role switching (`owner`, `accountant`, `viewer`), error/retry recovery, keyboard command palette (`Ctrl/Cmd + K`), RTL chart mirroring, and iOS/Android mobile responsiveness.

---

## 2. Applicable Installed Skills

- **`build-demo`**: Governs the strict two-phase workflow (`docs/PLAN.md` approval before scaffolding), milestone-by-milestone commits, final audits, mobile screenshot pass, and `README.md`.
- **`arabic-rtl-jordan`**: Guides Arabic default (`dir="rtl"`), English (`dir="ltr"`), logical Tailwind utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`), directional icon mirroring, `Intl.NumberFormat` with `currency: 'JOD'` (3 decimals) and `numberingSystem: 'latn'`, `Intl.DateTimeFormat`, `<bdi>`/`dir="ltr"` isolation for codes/phones/emails, `+962 70` fake numbers, `wa.me` links, and natural Modern Standard Arabic UI copy.
- **`mobile-ios-android`**: Enforces `viewport-fit=cover` + `interactive-widget=resizes-content`, `svh`/`dvh` sizing (no `100vh`), `>= 16px` mobile inputs to prevent iOS auto-zoom, `>= 44x44px` tap targets under `@media (pointer: coarse)`, safe-area padding on mobile bottom nav/drawers, `overscroll-behavior: contain`, `@media (hover: hover)` guards, and Playwright Mobile Safari / Mobile Chrome testing across 320–430 px widths.
- **`frontend-design`**: Establishes a calm, precision-engineered fintech ledger aesthetic (**Graphite & Cobalt Ledger**) distinct from the portfolio's earlier café (`#F4F6F2` olive/brass + Amiri/Fraunces), tourism (`#1A1310` dune/ochre + El Messiri/Fraunces), and real estate (`#F6F7F5` petrol + Plus Jakarta Sans/IBM Plex) demos.
- **`web-design-guidelines`**: Enforces semantic HTML, visible `:focus-visible` outlines, WCAG-compliant forms and live regions (`aria-live="polite"`), tabular numerals, URL state sync, `prefers-reduced-motion`, and proper truncation (`min-w-0`).
- **`accessibility`, `seo`, `performance`, `core-web-vitals`, `best-practices`, `web-quality-audit`**: Applied throughout implementation and verified in the post-build audit (WCAG 2.2 AA contrast, keyboard navigation, route/chart code splitting, meta/title tags, zero console errors, Lighthouse targets `>= 90` Perf/SEO/Best Practices and `>= 95` Accessibility).
- **`webapp-testing`**: Guides Playwright end-to-end verification against the production `dist/` static bundle served with SPA fallback.
- **`wrangler`**: Guides Cloudflare Pages static deployment verification from `dist/` without exposing `cloudflare.txt` or secrets.

---

## 3. Pages and User Flows

All routes live under clean SPA paths (no `/ar` or `/en` path prefixes; language persists in `localStorage` + `<html lang dir>`). Deep links resolve via static hosting SPA fallback (`public/_redirects` + `serve -s dist`).

1. **Login (`/login`)**
   - Calm split ledger sign-in panel with visible **Demo Credentials** table and one-click **Role Picker** (`Owner / مالك`, `Accountant / محاسب`, `Viewer / مشاهد`).
   - Pre-filled demo credentials form (`react-hook-form` + `zod`), password visibility toggle, inline Arabic/English language switcher and theme toggle, and clear **Demo Mode** banner.
   - Signing in redirects to the target `?redirect=` route or `/dashboard`.
2. **Dashboard (`/dashboard`, index `/` redirects to `/dashboard` when authenticated or `/login` when signed out)**
   - Top **Date-Range Selector** (`30d`, `90d`, `6m`, `12m`, or full 12-month history) driving KPI queries and charts.
   - **4 KPI Cards with Recharts Sparklines**: Total Collected Revenue (JOD), Outstanding Receivables (JOD), Overdue Balance (JOD + invoice count), and Average Days to Pay (days).
   - **Cash-Flow Chart (`Revenue vs. Expenses`)**: 12-month / range-filtered comparison with color-blind-safe palette, patterned/dashed contrast, and deliberate RTL axis/legend mirroring.
   - **Receivables Aging Chart**: Horizontal breakdown across `Current`, `1–30 days`, `31–60 days`, `61–90 days`, and `90+ days`.
   - **Recent Activity Feed**: Chronological log of invoice issuances, payments recorded, and overdue alerts with direct links.
3. **Invoices (`/invoices`)**
   - Server-style **TanStack Table** powered by `mockApi.listInvoices(query)` with simulated latency and retryable error states.
   - **URL-synchronized state** via TanStack Router search params: `q`, `status` (multi/single), `customerId`, `dateFrom`, `dateTo`, `sortBy`, `sortDir`, `page`, `pageSize`.
   - Toolbar: instant debounced search, status filter tabs/chips (`all`, `draft`, `sent`, `paid`, `overdue`, `cancelled`), customer dropdown filter, column visibility popover, **CSV Export** (UTF-8 BOM for Arabic Excel compatibility), and `+ New Invoice` CTA (hidden/disabled for `viewer`).
   - **Row selection & Bulk Actions Bar** (`Mark Paid`, `Mark Sent`, `Cancel`, `Export Selected CSV`) using optimistic updates + undo toast, gated by RBAC.
   - **Mobile view (`< 768px`)**: Structured responsive **Invoice Card List** with 44 px selection checkboxes and action triggers; **Tablet (`768px–1023px`)**: horizontal scroll table with **sticky first column** (`inline-start`).
4. **Invoice Detail, Create/Edit & Printable View (`/invoices/new`, `/invoices/$invoiceId`, `/invoices/$invoiceId/edit`)**
   - **Detail (`/invoices/$invoiceId`)**: Status workflow header (`Mark Sent`, `Mark Paid`, `Cancel`, `Duplicate`, `Edit`, `Print`), bilingual seller & customer blocks, itemized table with `tabular-nums` JOD values, payment summary, activity timeline, and WhatsApp follow-up link (`wa.me/96270...`) for unpaid/overdue invoices.
   - **Printable View**: Clean `@media print` stylesheet + dedicated **Print Preview mode** rendering an A4-proportioned bilingual Jordan tax invoice with a mock JoFotara-style QR placeholder clearly marked `DEMO ONLY — NOT AN OFFICIAL TAX INVOICE / نموذج تجريبي — ليست فاتورة ضريبية`.
   - **Create / Edit (`/invoices/new`, `/invoices/$invoiceId/edit`)**: `react-hook-form` (`useFieldArray`) + `zod` validation for customer selection, issue/due dates, tax rate toggle (default from Settings or 0% exempt), dynamic line items (description AR/EN, qty, unit price in JOD), and live deterministic **fils-precision subtotal, tax, and total computation**. Saving executes an **optimistic TanStack Query mutation** with an accessible toast and **Undo** action.
5. **Customers (`/customers`, `/customers/$customerId`)**
   - **Directory (`/customers`)**: Searchable, sortable table/card list of 40 Jordanian businesses showing city/neighborhood, contact person, `+962 70` phone, invoice count, total billed, and open/overdue balance; plus a modal/drawer to create or edit a customer (`owner`/`accountant` only).
   - **Customer Detail (`/customers/$customerId`)**: Account KPIs (Total Billed, Collected, Outstanding, Overdue), contact details with `tel:` and pre-filled WhatsApp reminder link, and the customer's full filtered invoice table linking to `/invoices/$invoiceId`.
6. **Reports (`/reports`)**
   - Date-range picker + **Grouping control** (`Monthly` vs `Quarterly`) + **Category/Status filter**.
   - Lazy-loaded Recharts analytical suite:
     - **Income Statement Cash Flow** (Collected Revenue, Expenses, Net Cash Flow).
     - **Expenses by Category** (6 Jordanian SME cost categories).
     - **Invoice Status Distribution & Collection Rate**.
     - **Top Customers by Revenue** breakdown table.
   - One-click **Export Report CSV** and **Print Summary**.
7. **Settings (`/settings`)**
   - **Company Profile**: Business name (AR/EN), Demo Tax ID, Amman address, phone.
   - **Preferences**: Language (`العربية` / `English`), Theme (`Light` / `Dark` / `System`), Default GST Tax Rate (`%`, e.g., `16.0`).
   - **Notifications**: Overdue alert threshold days, payment receipt toast toggle, weekly digest preview toggle.
   - **Role & Demo Controls**: Active role indicator, quick **Simulate API Error** toggle (to test error states on demand), and **Reset Demo Data** button with confirmation dialog.
   - **RBAC Rules**:
     - `viewer`: Full read-only banner; all form inputs and reset controls disabled (language & theme switcher in top bar still works locally).
     - `accountant`: Can toggle personal theme/language, **cannot modify Company Profile, Tax Rate, Notification rules, or Reset Demo Data** (locked with clear badge & tooltip/note).
     - `owner`: Full edit access.
8. **Command Palette (`Ctrl+K` / `Cmd+K`)**
   - Available globally when authenticated (and trigger button in top bar).
   - Fuzzy search across routes, top/recent invoices (`KD-2026-...`), and customers, plus quick commands (`Create Invoice`, `Switch Language`, `Toggle Theme`, `Switch Role`, `Sign Out`). Restricted commands respect active RBAC permissions.

### Primary User Flows

1. **Sign In & Role Switch:** Open `/login` -> select `Owner` (or `Accountant`/`Viewer`) -> sign in -> land on `/dashboard` in Arabic RTL -> inspect KPIs -> switch role from user menu or Settings -> observe restricted buttons lock cleanly.
2. **Filter & Bulk Update Invoices:** Navigate to `/invoices` -> filter by `Overdue` + search customer -> verify URL query string updates and persists on `page.reload()` -> select invoice(s) -> trigger `Mark Paid` -> observe instant optimistic update + Undo toast -> click `Undo` to verify rollback.
3. **Create Invoice -> Optimistic Save -> Print:** Open `/invoices/new` -> pick customer -> add 2 line items -> confirm JOD totals (3 decimals) -> save -> inspect `/invoices/$invoiceId` -> open printable view.
4. **Language & Theme Switching:** Toggle `العربية <-> English` and `Light <-> Dark` from header or `/settings` -> confirm `html[lang]`, `html[dir]`, logical spacing, and chart axes/legends update cleanly with zero layout overflow.

---

## 4. Features: Must-Have vs Nice-to-Have

### Must-Have
- Bilingual **Arabic (default, RTL)** and **English (LTR)** UI powered by `react-i18next`, with identical JSON translation dictionaries (`ar.json`, `en.json`), runtime `<html lang dir>` switching, and route preservation.
- Strict **3-decimal JOD (`fils`-safe) arithmetic** and `Intl.NumberFormat` (`numberingSystem: 'latn'`, `currency: 'JOD'`) + `Intl.DateTimeFormat`.
- **150 seeded invoices, 40 Jordanian SME customers, and 12 months of history** (plus categorized monthly expenses) persisted in `localStorage` behind a typed async mock API (`src/lib/mock-api/`) with realistic simulated latency (`180–400 ms`) and reproducible/occasional error simulation.
- **Role-based permissions (`owner`, `accountant`, `viewer`)** enforced across UI controls, route actions, and command palette.
- **Loading skeletons, designed empty states, and error states with retry buttons** on every data-driven screen.
- **URL-synchronized TanStack Table** on `/invoices` (sorting, filtering, search, pagination, column visibility, row selection, bulk actions, CSV export).
- **Invoice create/edit form** (`react-hook-form` + `zod`) with dynamic line items, computed totals, **optimistic updates with toast + undo**, and **printable invoice view**.
- **Dashboard & Reports** with lazy-loaded color-blind-safe Recharts visualizations that handle RTL deliberately, plus date-range and grouping controls.
- **Command Palette (`Ctrl/Cmd + K`)** and full keyboard navigation (`:focus-visible`, skip link, modal focus trapping).
- **Light, Dark, and System themes** on a shared CSS token system, plus persistent **Demo Mode** banner and footer attribution (`made by: Hayderov` / `المصمم و المطور: حيدروف`).
- **Mobile-first ergonomics**: drawer + safe-area bottom nav, card list / sticky-first-column responsive tables, `>= 16px` mobile inputs, `>= 44px` coarse-pointer tap targets, and static SPA fallback (`dist/`).
- **Playwright test suite**: full flow tests (sign in, filter invoices, create invoice, switch language & role, reload deep link) plus adapted `tests/mobile.spec.ts` across `Mobile Safari`, `Mobile Safari small`, `Mobile Chrome`, and `Desktop Chrome`.

### Nice-to-Have
- **WhatsApp Collection Follow-up Link** on overdue customer/invoice views (`https://wa.me/962700000190?text=...`) prefilled in the active language with invoice number and JOD balance due.
- **Demo Fault Injection Toggle** in Settings / Demo banner (alongside a tiny configurable background error rate, disabled during deterministic test runs unless toggled) so reviewers can trigger and test any screen's Retry recovery state on demand.
- **Keyboard shortcuts help hint** in the Command Palette (`G then D` -> Dashboard, `G then I` -> Invoices, `N` -> New Invoice).

---

## 5. Design Direction

To stand clearly apart from the café (`#F4F6F2` olive/brass), tourism (`#1A1310` sandstone/ochre), and real estate (`#F6F7F5` petrol) demos, **KaffaDesk** uses a **Graphite & Cobalt Fintech Ledger** aesthetic: calm, crisp, quiet surface layering, zero marketing gradients, zero tracked ALL-CAPS eyebrows, zero blurred multi-layer SaaS drop shadows, and razor-sharp tabular numbers.

### Typography
- **Arabic UI & Display:** **`Noto Sans Arabic`** (`@fontsource-variable/noto-sans-arabic` or `@fontsource/noto-sans-arabic` weights `400, 500, 600, 700`) — neutral, clean, and crisp at dense `12px–14px` table cells and compact KPI titles, with elevated line-height (`1.65` body, `1.35` headings) and zero letter-spacing or uppercase transforms.
- **English / Latin UI & Tabular Numerals:** **`Inter`** (`@fontsource-variable/inter`) with `font-variant-numeric: tabular-nums` and OpenType features (`cv02`, `cv03`, `cv04`, `cv11`, `tnum`) so JOD amounts (`1,420.750 JOD`) and dates align vertically across every ledger column.
- **Monospace Technical Accent:** **`JetBrains Mono`** (`@fontsource/jetbrains-mono` `400, 500`) used strictly on invoice reference IDs (`KD-2026-0148`), tax IDs, and keyboard shortcut badges (`Ctrl+K`).

### Shared Light & Dark Token System
| Token | Light Mode | Dark Mode | Role |
|---|---|---|---|
| `--bg-canvas` | `#F8FAFC` | `#0D1117` | App ground (cool slate / midnight graphite) |
| `--bg-surface` | `#FFFFFF` | `#151B23` | Cards, ledger tables, sidebar, sheets |
| `--bg-subtle` | `#F1F5F9` | `#1C2430` | Table headers, filter wells, hover fills |
| `--border-default` | `#E2E8F0` | `#283242` | 1px hairline ledger dividers |
| `--text-primary` | `#0F172A` | `#F1F5F9` | Primary figures, headings, ledger rows (>14:1 contrast) |
| `--text-secondary` | `#475569` | `#94A3B8` | Column headers, metadata, axis labels (>6:1 contrast) |
| `--accent-primary` | `#1D4ED8` | `#2563EB` | Primary Cobalt button fills, active nav border, focus rings (>=5.1:1 with white text) |
| `--accent-ink` | `#1D4ED8` | `#60A5FA` | Link text, badge text, and accent icons (>7.5:1 contrast on dark surfaces) |
| `--accent-foreground` | `#FFFFFF` | `#FFFFFF` | Text on primary accent fills (adjusted `#1D4ED8` / `#2563EB` for >=4.5:1) |
| `--accent-soft` | `#EFF6FF` | `#172554` | Active row tint, selected filter washes |
| `--demo-banner-bg` | `#FEF3C7` | `#2D2006` | Subtle Demo Mode notice surface (`#78350F` / `#FCD34D` ink) |

### Color-Blind-Safe Chart & Status Palette (Okabe-Ito Adapted)
Charts and status badges avoid red/green-only encoding by pairing **distinct hue + luminance separation + SVG stroke/pattern/icon cues**:
- **Revenue / Inflow / Paid:** Sky-Cobalt Blue (`#0284C7` light / `#38BDF8` dark), solid stroke/fill.
- **Expenses / Outflow:** Burnt Vermilion-Orange (`#C2410C` light / `#FB923C` dark), dashed line / diagonal hatch pattern on bar accents for dual-series legibility in grayscale or color-vision deficiency.
- **Net Cash Flow / Trend:** Deep Violet (`#6D28D9` light / `#A78BFA` dark) with distinct circular/square point markers.
- **Aging Buckets (`Current` -> `90+`):** Blue (`#0284C7`) -> Teal (`#0F766E`) -> Amber (`#B45309`) -> Orange (`#C2410C`) -> Crimson (`#B91C1C`) in Light Mode (and bright luminance-matched `#38BDF8` / `#2DD4BF` / `#FBBF24` / `#FB923C` / `#F87171` in Dark Mode), always accompanied by numeric labels & text buckets.
- **Status Badges (Icon + Text + Tint):** `Paid` (Check icon, Teal-Emerald), `Sent` (Send icon, Cobalt), `Draft` (File icon, Slate), `Overdue` (Alert icon, Crimson-Orange), `Cancelled` (Slash icon, Muted Slate).

### Deliberate RTL Chart Handling
- Recharts internal SVG bounding-box calculations can break under CSS `direction: rtl`. Therefore:
  1. Each chart wrapper sets `dir="ltr"` **only on the inner Recharts `<ResponsiveContainer>` SVG host** so SVG tooltips and SVG measurement coordinates stay bug-free in WebKit and Chromium.
  2. **Axes mirror programmatically when `isRtl === true`**:
     - **Time-series Cash Flow & Sparklines:** `<XAxis reversed={isRtl} />` makes chronological flow move **right-to-left** in Arabic (oldest at right -> latest at left, matching natural Arabic timeline reading), and `<YAxis orientation={isRtl ? 'right' : 'left'} />` anchors JOD scale ticks on the Arabic `inline-start` (right) edge.
     - **Horizontal Bar Charts (Aging & Expenses by Category):** `<YAxis orientation={isRtl ? 'right' : 'left'} />` places category labels on the right edge (`inline-start`) and `<XAxis reversed={isRtl} />` grows bars right-to-left.
  3. **Custom HTML Legends & Tooltips** inherit the outer document `dir` (`rtl` or `ltr`), use `text-start`, and format all JOD numerals via `Intl.NumberFormat` (`latn`).

### Motion
- Restrained, functional transitions (`150ms–220ms` `cubic-bezier(0.2, 0, 0, 1)`) strictly on `transform` and `opacity` (drawer slide, modal/command palette scale-fade, toast slide, subtle KPI crossfade on range change).
- Zero bounce, zero continuous loops, and full `@media (prefers-reduced-motion: reduce)` bypass.

---

## 6. Tech Stack (with Rationale)

| Technology | Rationale |
|---|---|
| **Vite + React 19 + TypeScript (`strict: true`)** | Fast SPA bundler generating static `dist/` output with strict type safety and zero `any`. |
| **TanStack Router (`@tanstack/react-router`)** | Type-safe SPA routing, route-level lazy code splitting (`lazyRouteComponent`), `beforeLoad` auth guards, and first-class URL search-param validation (`zod`). |
| **TanStack Query (`@tanstack/react-query`)** | Standardized loading, error/retry, caching, stale-while-revalidate, and **optimistic mutation rollback** for invoice/customer/settings updates. |
| **TanStack Table (`@tanstack/react-table`)** | Headless sorting, filtering, pagination, column visibility, and row selection synced cleanly to URL search params. |
| **Recharts (`recharts`)** | Composable SVG charts (`AreaChart`, `BarChart`, `LineChart` sparklines) lazy-loaded via `React.lazy` so initial bundles stay lean. |
| **Tailwind CSS v4 + shadcn/ui (Radix UI)** | CSS-first `@theme` design tokens, native logical utilities (`ms-*`, `pe-*`, `start-*`), and accessible WCAG-compliant primitives (Dialog, Sheet, DropdownMenu, Select, Checkbox, `cmdk` Command). |
| **react-hook-form + zod** | Zero-re-render form state and schema-driven validation with localized Arabic/English field error messages and fils-safe numeric parsing. |
| **Zustand (`zustand`)** | **Justified strictly for synchronous cross-cutting client/session state** (`session` user/role, `theme`, `simulateApiError` toggle, and `commandOpen`) accessed both inside React components and outside React by TanStack Router `beforeLoad` guards and the `mockApi` fault-injection layer without context prop-drilling. |
| **react-i18next (`i18next` + `react-i18next`)** | Mature React SPA i18n with Arabic (`ar`, default) and English (`en`), `localStorage` persistence, and strict key typing. |
| **Typed In-Memory Mock API + `localStorage`** | Delivers realistic async latency (`180–400 ms`), deterministic 150-invoice / 40-customer seeding, persistent CRUD mutations, and deterministic/toggleable error states without MSW Service Worker registration issues on WebKit or static subpaths. |
| **Playwright + ESLint + Prettier** | Verifies functional flows and mobile rules (`Mobile Safari`, `Mobile Safari small`, `Mobile Chrome`, `Desktop Chrome`) against the built `dist/` bundle. |

---

## 7. Hosting and Data Plan

- **$0 Static Hosting:** Vite compiles pure static HTML/JS/CSS into `dist/`. Zero Node runtime, zero server actions, zero paid databases, zero secret keys in the repo.
- **SPA Fallback on Static Hosts:**
  - `public/_redirects` includes `/* /index.html 200` (supported by Netlify and Cloudflare Pages) and no `404.html` is emitted so Cloudflare Pages automatically serves `index.html` on deep-link refreshes (e.g. `/invoices/KD-2026-0042`, `/customers/cust-008`).
  - `public/_headers` configures security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`) and immutable caching on `/assets/*`.
  - Locally tested with `pnpm dlx serve -s dist -l 4173` (`-s` single-page app fallback flag).
- **Demo Mode & Persistence:** Every write (create invoice, edit status, bulk update, customer edit, settings update) persists to `localStorage` (`kaffadesk_db_v1`, `kaffadesk_session_v1`, `kaffadesk_prefs_v1`). A permanent subtle **Demo Mode** bar and Settings **Reset Demo Data** button allow instant state recovery.

---

## 8. Data Model (`src/types/domain.ts`)

```ts
export type Locale = 'ar' | 'en';
export type UserRole = 'owner' | 'accountant' | 'viewer';
export type ThemeMode = 'light' | 'dark' | 'system';

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

export type ExpenseCategory =
  | 'salaries'
  | 'rent_utilities'
  | 'cloud_telecom'
  | 'logistics_fuel'
  | 'inventory_supplies'
  | 'marketing_legal';

export interface DemoUser {
  id: string;
  email: string;
  nameAr: string;
  nameEn: string;
  role: UserRole;
  titleAr: string;
  titleEn: string;
}

export interface Customer {
  id: string;
  code: string; // e.g., CUST-001
  nameAr: string;
  nameEn: string;
  contactNameAr: string;
  contactNameEn: string;
  cityAr: string;
  cityEn: string;
  neighborhoodAr: string;
  neighborhoodEn: string;
  phone: string; // synthetic +962 70 000 xxxx
  email: string;
  taxNumber: string;
  createdAt: string;
}

export interface InvoiceLineItem {
  id: string;
  descriptionAr: string;
  descriptionEn: string;
  quantity: number;
  unitPriceFils: number; // integer fils (1 JOD = 1000 fils) for exact 3-decimal math
  lineTotalFils: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string; // e.g., KD-2026-0001
  customerId: string;
  status: InvoiceStatus;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  paidDate?: string; // YYYY-MM-DD
  paymentMethod?: 'cliq' | 'bank_transfer' | 'cash' | 'cheque';
  taxRatePercent: number; // e.g., 16 or 0
  subtotalFils: number;
  taxFils: number;
  totalFils: number;
  lineItems: InvoiceLineItem[];
  notesAr?: string;
  notesEn?: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  date: string;
  category: ExpenseCategory;
  vendorAr: string;
  vendorEn: string;
  amountFils: number;
  reference: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  actorNameAr: string;
  actorNameEn: string;
  type: 'invoice_created' | 'invoice_updated' | 'invoice_paid' | 'invoice_cancelled' | 'settings_updated' | 'customer_created';
  entityId: string;
  entityLabel: string;
  amountFils?: number;
}

export interface CompanySettings {
  companyNameAr: string;
  companyNameEn: string;
  taxNumber: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  email: string;
  defaultTaxRatePercent: number;
  notifications: {
    overdueAlerts: boolean;
    overdueGraceDays: number;
    paymentToasts: boolean;
    weeklyDigest: boolean;
  };
}
```

---

## 9. Folder Structure

```text
Project4/
├── docs/
│   ├── PLAN.md
│   └── screenshots/              # Mobile/desktop screenshots for README
├── public/
│   ├── _headers                  # Security + asset caching headers
│   ├── _redirects                # /* /index.html 200 SPA fallback
│   └── favicon.svg               # Custom geometric KaffaDesk mark
├── src/
│   ├── app/
│   │   ├── router.tsx            # TanStack Router tree, search schemas, beforeLoad auth guards
│   │   ├── providers.tsx         # QueryClientProvider, i18n, Theme sync, Toast region
│   │   └── AppShell.tsx          # Responsive sidebar/drawer, mobile bottom nav, Demo banner, Command Palette
│   ├── components/
│   │   ├── ui/                   # Customized shadcn/ui primitives (Button, Card, Dialog, Sheet, Table, Badge, Command, Skeleton...)
│   │   ├── common/               # StatusBadge, JodAmount, LoadingState, EmptyState, ErrorState, RoleGuardNotice, Footer
│   │   └── charts/               # Lazy-loaded Recharts wrappers (RtlChartContainer, CashFlowChart, AgingChart, Sparkline, ExpenseCategoryChart)
│   ├── data/
│   │   ├── seed.ts               # Deterministic generator: 40 Jordanian customers, 150 invoices, 12m expenses, activities
│   │   └── auth-users.ts         # Demo user profiles for owner, accountant, viewer
│   ├── features/
│   │   ├── auth/                 # LoginPage, DemoCredentialsPanel, RolePicker
│   │   ├── dashboard/            # DashboardPage, KpiGrid, DateRangePicker, RecentActivityCard
│   │   ├── invoices/             # InvoicesPage, InvoicesTable, InvoiceMobileCards, BulkActionsBar, InvoiceDetailPage, InvoiceFormPage, PrintableInvoice
│   │   ├── customers/            # CustomersPage, CustomerDetailPage, CustomerFormDialog
│   │   ├── reports/              # ReportsPage, ReportFilters, ReportsExport
│   │   ├── settings/             # SettingsPage, DemoControlsCard
│   │   └── command-palette/      # CommandPaletteDialog (Ctrl/Cmd+K)
│   ├── i18n/
│   │   ├── index.ts              # i18next config (ar default, localStorage persistence, <html lang dir> sync)
│   │   ├── types.ts              # Typed translation resource module augmentation
│   │   └── locales/
│   │       ├── ar.json
│   │       └── en.json
│   ├── lib/
│   │   ├── mock-api/             # client.ts (latency, fault injection, localStorage repo), queries.ts, mutations.ts (optimistic + undo)
│   │   ├── format.ts             # filsToJod, formatJod, formatDate, formatNumber (Intl + latn)
│   │   ├── csv.ts                # UTF-8 BOM CSV serializer & download trigger
│   │   ├── permissions.ts        # RBAC capability matrix (canEditInvoice, canEditSettings, etc.)
│   │   └── utils.ts              # cn() and small pure helpers
│   ├── stores/
│   │   └── app-store.ts          # Zustand store (session, theme, sidebar/command state, fault simulation)
│   ├── styles/
│   │   ├── globals.css           # Tailwind v4 @import + light/dark tokens + @media print + @media (pointer: coarse) 44px rules
│   │   └── fonts.ts              # @fontsource imports (Inter, Noto Sans Arabic, JetBrains Mono)
│   ├── types/
│   │   └── domain.ts
│   └── main.tsx
├── tests/
│   ├── flows.spec.ts             # Core user flows: login, URL table filter, create invoice + undo, language & role switching, deep-link refresh
│   └── mobile.spec.ts            # Adapted from tests.mobile.example.ts (Mobile Safari, iPhone SE 320px, Mobile Chrome, Desktop Chrome + screenshots)
├── .env.example
├── .gitignore
├── .prettierrc
├── eslint.config.js
├── index.html
├── package.json
├── playwright.config.ts          # Configured for dist/ (`serve -s dist -l 4173`) & all 4 Playwright projects
├── tsconfig.json                 # strict: true, noUncheckedIndexedAccess: true
├── tsconfig.app.json
└── vite.config.ts                # Tailwind v4 plugin + manualChunks vendor splitting + hidden sourcemaps
```

---

## 10. Localization Plan (Arabic Default & English)

- **Default Language:** `ar` (`<html lang="ar" dir="rtl">`), persisted in `localStorage` (`kaffadesk_locale`), switchable from any screen (Login header, AppShell top bar, Settings, Command Palette) while staying on the exact current route and preserving URL search params.
- **Strict Dictionary Parity:** `src/i18n/locales/ar.json` and `src/i18n/locales/en.json` share identical nested keys verified via TypeScript (`i18next` `CustomTypeOptions`). Zero hardcoded UI strings.
- **Logical Layout Rules:** Only logical Tailwind utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s`, `rounded-s-*`). Directional icons (chevrons, back arrows, pagination prev/next) flip in `rtl`; non-directional icons (logo, checkmarks, print, calendar, download) never flip.
- **Numbers, Currency & Direction Isolation:**
  - Every currency figure passes through `formatJod(fils, locale)` using `Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', { minimumFractionDigits: 3, maximumFractionDigits: 3, numberingSystem: 'latn' })` paired with localized currency unit (`د.أ` / `JOD`) and `tabular-nums`.
  - Invoice codes (`KD-2026-0042`), phone numbers (`+962 70 000 0190`), emails, and tax numbers render inside `<bdi dir="ltr">` so mixed RTL/LTR strings never scramble.
  - Arabic copy uses natural Modern Standard Arabic financial terminology (e.g., `المستحقات المتأخرة`, `أعمار الذمم`, `مسودة`, `مرسلة`, `مدفوعة`, `متأخرة`, `ملغاة`, `ضريبة المبيعات`) and will be flagged as "needs native review" in `README.md`.

---

## 11. Milestones & Acceptance Criteria

### Milestone 1: Scaffold, Tokens, i18n, Seed Data & Mock API Layer
- [x] **Scope:**
  - Initialize Vite + React + TypeScript (`strict: true`), Tailwind v4, shadcn/ui base styles, ESLint, Prettier, `.env.example`, `.gitignore`, `public/_headers`, `public/_redirects`.
  - Configure self-hosted fonts (`Inter`, `Noto Sans Arabic`, `JetBrains Mono`), shared Light/Dark/System token system, `prefers-reduced-motion`, and `@media (pointer: coarse)` `44px` interactive target rules.
  - Implement `react-i18next` (`ar` default, `en`) with base `ar.json`/`en.json`, `formatJod` (`fils` math + `latn` numerals), RBAC permissions matrix, Zustand `useAppStore`, and deterministic seed generator (`40` Jordanian customers, `150` invoices over `12` months, `90` categorized expenses, activity log) + `mockApi` with latency and toggleable error injection.
- **Acceptance Criteria:**
  - `tsc`, ESLint, Prettier, and Vite production build (`dist/`) succeed cleanly with zero `any` or lint warnings.
  - Seed generator produces deterministic totals with zero floating-point drift in `fils` calculations.
- **Verification:** `pnpm lint && pnpm typecheck && pnpm build`

### Milestone 2: App Shell, Auth/Role Flow, Command Palette & Dashboard
- [x] **Scope:**
  - Set up TanStack Router with code-split routes, `beforeLoad` auth/RBAC checks, and TanStack Query provider.
  - Build `/login` (visible demo credentials, role picker `owner`/`accountant`/`viewer`, `react-hook-form` + `zod`, language & theme toggles).
  - Build `AppShell` (desktop sidebar, mobile slide-over drawer, mobile safe-area bottom nav, top bar with language/theme/role/error-simulator controls, persistent Demo Mode banner, footer with `made by: Hayderov` / `المصمم و المطور: حيدروف`).
  - Build `Ctrl/Cmd + K` Command Palette (`cmdk`) and `/dashboard` with date-range selector, 4 KPI cards + lazy-loaded Recharts sparklines, Cash-Flow chart, Receivables Aging chart (RTL-aware axes), Recent Activity feed, skeletons, empty states, and retryable error states.
- **Acceptance Criteria:**
  - Signing in as any role routes to `/dashboard`, persists on reload, and locks restricted UI accordingly.
  - Charts render cleanly in Light/Dark themes and Arabic/English RTL/LTR with no clipping or console errors.
- **Verification:** `pnpm lint && pnpm typecheck && pnpm build`

### Milestone 3: Invoices Table, Optimistic Detail/Create/Edit & Printable Tax Invoice
- [x] **Scope:**
  - Build `/invoices` with TanStack Table synced to URL search params (`q`, `status`, `customerId`, `dateFrom`, `dateTo`, `sortBy`, `sortDir`, `page`, `pageSize`), column visibility menu, row selection + RBAC-aware bulk actions, UTF-8 BOM CSV export, mobile card layout (`< md`), and sticky first-column tablet layout (`md–lg`).
  - Build `/invoices/$invoiceId`, `/invoices/new`, and `/invoices/$invoiceId/edit` using `react-hook-form` (`useFieldArray`) + `zod`, live JOD subtotal/tax/total computation, **optimistic updates with accessible Undo toast**, and `@media print` bilingual **Printable Invoice View** (with Demo-only watermark/QR badge).
  - Ensure loading skeletons, empty states, and error/retry states on every invoices view.
- **Acceptance Criteria:**
  - Filtering/sorting/paginating updates URL search params and restores exact view on page reload.
  - Creating/editing/marking paid updates list & dashboard totals optimistically and cleanly rolls back on clicking Undo.
  - `viewer` is strictly read-only; `accountant` and `owner` can create/edit/bulk-update.
- **Verification:** `pnpm lint && pnpm typecheck && pnpm build`

### Milestone 4: Customers, Reports, Settings & Full RBAC Polish
- [x] **Scope:**
  - Build `/customers` and `/customers/$customerId` (40 Jordanian SMEs, search/sort, add/edit customer dialog, balance breakdown, WhatsApp `wa.me` follow-up link, customer invoice table).
  - Build `/reports` (date-range + monthly/quarterly grouping, lazy-loaded Recharts Cash Flow, Expenses by Category, Status Distribution, Top Customers table, CSV export, print summary).
  - Build `/settings` (profile, language, theme Light/Dark/System, default tax rate, notifications, Demo Fault Injection toggle, Reset Demo Data modal) with full RBAC enforcement (`accountant` locked out of company/tax settings, `viewer` read-only).
- **Acceptance Criteria:**
  - Changing default tax rate in Settings (as `owner`) reflects on newly created invoices.
  - Switching roles updates UI permissions immediately across Settings, Invoices, Customers, and Command Palette.
- **Verification:** `pnpm lint && pnpm typecheck && pnpm build`

### Milestone 5: Playwright Flow Tests, Mobile Safari/Chrome Pass, Quality Audits & README
- [x] **Scope:**
  - Configure `playwright.config.ts` (`dist/` served via `pnpm dlx serve -s dist -l 4173`) with `Mobile Safari`, `Mobile Safari small`, `Mobile Chrome`, and `Desktop Chrome` projects.
  - Implement `tests/flows.spec.ts` (sign in, URL table filtering, create invoice + optimistic toast/undo, switch language & role, deep-link refresh) and `tests/mobile.spec.ts` (overflow, >=16px inputs, >=44px tap targets on mobile, viewport meta, full-page screenshots at 320, 360, 390, and 430 px in `ar` and `en`).
  - Run quality, accessibility, SEO, and performance audits against the production `dist/` build, fix all high-severity findings, review all screenshots, and complete `README.md`.
- **Acceptance Criteria:**
  - All Playwright tests pass across all 4 browser/device projects with zero horizontal overflow at 320 px.
  - `pnpm lint && pnpm typecheck && pnpm build` pass and `dist/` is verified locally before final handoff.
- **Verification:**
  - `pnpm lint && pnpm typecheck && pnpm build`
  - `pnpm exec playwright test`

---

## 12. Risks and Out-of-Scope Items

- **Risks:**
  1. **Recharts SVG RTL bugs:** Recharts `<ResponsiveContainer>` and tooltips miscalculate mouse offsets if wrapped in `direction: rtl`. *Mitigation:* Isolate Recharts SVG inside `dir="ltr"` while reversing `<XAxis>` and orienting `<YAxis>` to `right` when Arabic is active, plus HTML/RTL tooltips & legends.
  2. **Dense tables vs. 44 px mobile tap targets:** Financial tables pack compact checkboxes and icon buttons on desktop that fail mobile touch rules. *Mitigation:* Enforce `min-h-11 min-w-11` (`44px`) on buttons/checkbox wrappers inside `@media (pointer: coarse)` and render structured card rows below `768px`.
  3. **Bundle size from Recharts + TanStack + Radix:** *Mitigation:* Route-level lazy splitting in TanStack Router, `React.lazy` around all Recharts components, and Vite `manualChunks`.
  4. **Static deep-link 404s:** *Mitigation:* Ship `public/_redirects` (`/* /index.html 200`), avoid emitting `404.html` for Cloudflare Pages SPA mode, and test `page.reload()` on nested routes against `serve -s dist`.
- **Out of Scope:**
  - Real backend server, database, JWT/OAuth authentication, or payment gateway processing.
  - Live JoFotara / ISTD XML submission or official tax-compliant digital signatures.
  - Automated multi-currency FX conversion (demo operates strictly in JOD with 3 decimals).
