# Project Context

## Purpose

**Parc Watch** — a single-screen priority list for an automotive retail/service
business. It answers one question: *of every vehicle we have on the road, which
owners should we contact first?*

A vehicle is flagged when any of these is true:

- it has at least one **unfixed safety recall**;
- it is **overdue for service**;
- its **battery has dropped below 80%** of original capacity.

The headline number is the count of vehicles needing attention; below it are
three worklists (Recalls / Service / Battery), each sorted by urgency and
capped at the top 200 rows so a service desk can work down it. A marque filter
(All / Toyota / Lexus) applies to every panel at once.

"Parc" is the motor-industry term for the whole population of vehicles in
service in a market (from French *parc automobile*) — the header carries a short
gloss so first-time users aren't left guessing.

Live: https://vehicle-priority-7474651940795633.aws.databricksapps.com

## Tech Stack

- **Databricks AppKit 0.38.1** — `@databricks/appkit` (server) and
  `@databricks/appkit-ui` (React components, ECharts charts, DataTable)
- **TypeScript + React** client, Node server, Vite build
- **Tailwind CSS v4** with AppKit's CSS custom-property theme (oklch tokens)
- **Databricks SQL warehouse** (`33fd07159711dafd`) for all reads, via AppKit's
  **analytics** plugin — file-based SQL, no hand-written query endpoints
- **Unity Catalog** table `servco_02.parc_watch.vehicle360` (250,000 rows, one
  row per VIN) — a `DEEP CLONE` of the read-only demo table
  `workshop_demo.automotive_mobility.vehicle360`
- Deployed to **Databricks Apps**; `lucide-react` for icons

No Lakebase and no database: the app is read-only and saves nothing.

## Project Conventions

### Code Style

- The whole UI is one component file, `client/src/App.tsx`, with small local
  presentational components (`Headline`, `HeadlineSkeleton`, `LaneCard`,
  `Worklist`) below the default export. No router, no `pages/` directory — the
  scaffold's was deleted.
- Tailwind utility classes inline; multi-condition class lists are assembled
  with an array + `.join(' ')` rather than a helper library.
- Theme tokens only — `text-destructive`, `bg-primary`, `text-muted-foreground`,
  `--chart-N`. **Never** hardcode hex colours.
- Numbers formatted through a module-level `Intl.NumberFormat`; a `pct()` helper
  renders shares; `tabular-nums` on every figure that can change.
- `type` aliases over `interface`; string-literal unions (`Lane`, `Marque`) over
  enums.
- **Never** write `as unknown as <T>` (AppKit lint forbids double assertions).

### Architecture Patterns

- **One SQL file per question** in `config/queries/`; the filename *is* the
  `queryKey`. Currently: `parc_summary`, `recall_worklist`, `service_worklist`,
  `battery_worklist`, `recalls_by_model`.
- Every query declares `-- @param make STRING` and applies
  `WHERE (:make = 'All' OR make = :make)`, so one filter drives all five.
- Params are built once with `useMemo` (`{ make: sql.string(marque) }`) and
  passed to `useAnalyticsQuery` and to the `DataTable`/`BarChart`
  `parameters` prop. **Un-memoised params cause a query loop.**
- `npm run typegen` regenerates `shared/appkit-types/analytics.d.ts`, which
  augments AppKit's `QueryRegistry`. **Run typegen before writing UI code
  against a new query** or the key won't typecheck.
- Aggregation happens in SQL, never in the client. Worklists carry
  `LIMIT 200` because `DataTable` pages client-side.
- Loading / empty / error are all handled explicitly at the top of the page —
  `Skeleton` while loading, a destructive `Alert` on error, `Empty` when the
  filter matches no vehicles.

### Testing Strategy

Typecheck and build are the gate: `npm run typecheck`
(`tsc -b tsconfig.server.json && tsc -b tsconfig.client.json`) then
`npm run build`, then deploy and open the URL.

The scaffolded `tests/smoke.spec.ts` is deliberately untouched and no Playwright
browsers are installed — this is a workshop project where the live URL is the
gate. Don't add `databricks apps validate` or a browser test to the loop unless
someone asks for tests.

### Git Workflow

Single `main` branch, no PRs, commit early and often — each commit also syncs the
project to `/Workspace/Users/{email}/projects/vehicle-priority/`. Commit
subjects are written in the present tense and describe the user-visible outcome
("Recalls-by-model chart sits full width below the list"), not the mechanism.
Never commit a `.git` folder into the Workspace, and never put a token in a
remote URL or a tracked file.

## Domain Context

Column semantics that matter when writing queries against `vehicle360`:

- `open_recall_count` — count of unfixed recalls; `> 0` means the vehicle is
  unsafe to leave alone. Sum it for campaign sizing, count vehicles for calls.
- `service_due` — boolean. `last_service_date IS NULL` means *never serviced*,
  which is worse than merely overdue, so those sort to the top via
  `ORDER BY days_since_last_service DESC NULLS FIRST`.
- `battery_soh_pct` — state of health, % of original capacity. **NULL for
  non-electrified vehicles**, so "battery at risk" must be measured against the
  count of rows where it is non-null, never against the whole parc.
- `top_failing_system` — the subsystem most often repaired; shown as a "watch
  area" hint, frequently null.
- `held_as` — how the customer holds the vehicle (owned / leased / financed).

Two known data quirks, deliberately not hidden:

- `last_known_odometer_km` clusters in a narrow ~159k–240k band — plausible
  ranking signal, implausible as a real odometer distribution.
- A few `days_since_last_service` values are **negative**, from future-dated
  service bookings. Nothing filters them out.

## Important Constraints

- **Three identities, and they are not interchangeable.**
  - `DEFAULT` (workshop service principal) builds and deploys.
  - `databricks-me` reads as the signed-in attendee, respecting their grants.
  - The **app** runs as its *own* service principal
    (`app-3xf26u vehicle-priority`, client id
    `20bb18d5-8b78-4422-a22c-c48d93fc11fb`) and needs explicit UC grants —
    `USE CATALOG` on `servco_02` plus `USE SCHEMA, SELECT` on
    `servco_02.parc_watch`. This is why the source table was cloned out of
    `workshop_demo`: the app SP could not be granted access there.
- `databricks.yml` pins `profile: DEFAULT`, because both `DEFAULT` and `me`
  match the workspace host and the CLI otherwise errors with "multiple profiles
  matched".
- `npm run typegen` / `npm run build` need
  `DATABRICKS_CONFIG_FILE=$HOME/.databrickscfg` — the ambient
  `DATABRICKS_CONFIG_FILE` points at an attendee-scoped config with no `DEFAULT`
  profile. Credentials come from `~/.databrickscfg` only.
- `workshop_demo` is **read-only**: clone before anything that writes.
- Queries whose filename lacks `.obo.` run as the app's service principal, not
  the end user. There is no per-user row filtering in this app.
- Deploy with `databricks apps deploy -t default --profile DEFAULT`. A cold
  start exceeds the foreground command timeout — background it and poll
  `compute_status.state` for `ACTIVE` and the newest deployment for `SUCCEEDED`.
  A timeout is not a failure.
- This workspace is **deleted when the workshop ends**. The Workspace sync is
  not a backup; keeping the project means pushing to an owned git remote or
  downloading the files.

## External Dependencies

- **Databricks SQL warehouse** `33fd07159711dafd` — every read; a cold warehouse
  is the usual cause of a slow first paint or the error state appearing.
- **Unity Catalog** — `servco_02.parc_watch.vehicle360` (live source) cloned from
  `workshop_demo.automotive_mobility.vehicle360` (upstream, read-only).
- **Databricks Apps** — hosting, at the URL above.
- **npm** — `@databricks/appkit`, `@databricks/appkit-ui` (never pin or upgrade
  these by hand; the scaffold sets the matching pair), `lucide-react`,
  `tailwindcss`.
