# SPSIL Operations Platform

PPC Control Tower + HR Performance Management dashboard for **Shreeyam Power & Steel Industries Limited**, built from the ScalePods proposal *"PPC-Led Business Planning & Performance Management"*. Powered by ScalePods.

Next.js (App Router) · TypeScript · Tailwind v4 · Recharts. All data is **dummy sample data** (no SPSIL figures).

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Where things are

| Path | Proposal section |
|---|---|
| `/` | Operational Control Tower (management dashboard, exception queue) |
| `/ppc/planning` | Sales target → production planning, gap alerts |
| `/ppc/materials` | Raw-material requirement & procurement intelligence (approval flow) |
| `/ppc/capacity` | Capacity, furnace, boiler & power planning (scenario planner) |
| `/ppc/weighbridge` | Weighbridge workflow & variance clearance |
| `/hr`, `/hr/kra-kpi`, `/hr/mapping` | KRA/KPI, scorecards, management dashboard, responsibility mapping |
| `/modules/audit-checker`, `/modules/crr` | Optional future modules |
| `/platform/*` | Integrations & security, data readiness, roadmap & next steps |
| `/proposal`, `/commercials` | Proposal overview, pricing, opex, support/AMC |

The top-bar **role switcher** demonstrates the proposal's human-approval rules (e.g. only authorised purchase staff approve procurement; AI never sets prices).

## Connecting Supabase later

* `lib/data.ts` – seed rows; each exported array maps 1:1 to a table (`products`, `materials`, `purchase_orders`, `weigh_records`, `employees`, `kpis`, `sap_txns`, `mapping_rules`, `audit_docs`, `crr_customers`, `connectors`, `data_checklist`).
* `lib/calc.ts` – pure calculation layer (cascade, coverage/alerts, capacity, achievement). Keep it; feed it rows from Supabase.
* `lib/store.tsx` – shared client state seeded from `lib/data.ts`. Replace seeds with fetched rows and make the setters (`decideAction`, `clearWeigh`, `setTarget`, …) write through.
* Page-local `useState` (KPIs, mapping, CRR, checklist) follows the same pattern.
* Conversion norms in `defaultNorms` are **placeholders**; SPSIL supplies validated norms in discovery.

## Roles, scoping and period filter (demo)

Sign in with any of these (password `Demo@1234`): management@, planner@, purchase@, finance@, sales@ (R. Sharma), sales2@ (A. Sen), hr@, prodhead@ — all `@spsil.demo`.
Each role gets its own dashboard, navigation and data scope (sales sees own customers/leads/orders; department head sees own department; purchase sees purchase-side audits). Blocked routes redirect to `/dashboard`.
The global period bar (yesterday … FY-to-date, custom) drives every KPI, chart and register. Data is generated deterministically in `lib/history.ts`; each generator maps to a future Supabase table. Auth and scoping are client-side demo only — real protection must come from Supabase Auth + RLS.
