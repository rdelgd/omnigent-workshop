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

- Four client files, and the split is deliberate:
  - `client/src/App.tsx` — the app shell (header, routing, keyboard, action
    dispatch), the parc page, and the analyst. Small local presentational
    components (`Headline`, `LaneCard`, `Worklist`, `AnswerList`) sit below the
    default export.
  - `client/src/types.ts` — the vocabulary both surfaces share (`Lane`,
    `Marque`, `Route`, `GuideAction`). It exists to break the cycle between the
    page and the guide; it imports nothing from either.
  - `client/src/guide.tsx` — `GUIDE`, the registry that **is** the app's
    self-documentation. Pure data plus prose.
  - `client/src/DocsPage.tsx` / `client/src/CommandPalette.tsx` — the two
    renderings of `GUIDE`.
- Still no router and no `pages/` directory — the scaffold's was deleted. The
  view comes from the URL hash (`#docs`, `#docs/glossary`), read by `readRoute()`
  in `App.tsx`, with `hashchange`/`popstate` listeners so back and forward work.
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
- **Every query runs on behalf of the signed-in user.** AppKit decides this from
  the filename, not the call site: `<key>.sql` executes as the app's service
  principal with a shared cache, `<key>.obo.sql` executes as the user with a
  per-user cache. All five files here are `.obo.sql` **deliberately** — this app
  is kept as a reference implementation of per-user auth, so Unity Catalog row
  filters and column masks apply per person rather than being re-implemented in
  app code. The `.obo` segment is stripped from the `queryKey`, so
  `recall_worklist.obo.sql` is still `useAnalyticsQuery('recall_worklist', …)`
  and renaming needs no UI change — only `npm run typegen`.
- Consequence of the above: **every user needs `SELECT` on
  `servco_02.parc_watch.vehicle360`** (plus `USE CATALOG`/`USE SCHEMA`) in their
  own right. A user without it sees the error state, not an empty list. The app
  SP's own grants no longer cover the worklists — only Genie's space binding.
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
- **The app documents itself from one registry.** `GUIDE` in `client/src/guide.tsx`
  is the single source of truth for what the app can do: the docs page renders it
  as prose, the ⌘K palette renders the same entries as runnable commands. A new
  capability gets a `GuideEntry` and appears in both, or it appears in neither —
  which is the only way a self-documenting page stays honest. Actions are **data**
  (`GuideAction`, a discriminated union), never callbacks, so the registry stays a
  pure description and `App.runAction` keeps sole ownership of the state each one
  touches. Adding an action kind means extending that union and the `switch`;
  `ENTRY_ICONS` is keyed by `GuideAction['kind']` so a missing icon is a type error.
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

### Documentation — the ideation layer only

Insights, patterns and ideas surfaced while working go into a **Reffy artifact**
under `.reffy/artifacts/` — a new kebab-case markdown file or an addition to an
existing one, then `reffy reindex && reffy validate`. That is the standing
preference for this workspace: durable knowledge belongs in the indexed
artifact layer rather than scattered across ad-hoc markdown.

**The planning layer is deliberately unused here.** Do not create anything under
`.reffy/reffyspec/specs/` or `.reffy/reffyspec/changes/` unless asked. This is a
demo workspace being used to capture what we learn, not to run a spec-driven
change process — the user knows those conventions and has chosen not to use them
for now.

`README.md` stays as it is — a short orientation page for someone opening the
repo (what it is, the live URL, how to run it). It is not where findings go.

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
- `battery_soh_pct` — state of health, % of original capacity. **NULL unless
  `powertrain` is `phev` or `bev`** — it is null for `ice` *and* for conventional
  `hybrid`, so "electrified" is the wrong word for the denominator. Only 19,326
  of 250,000 rows have a value. Any battery share must be measured against the
  non-null rows, never against the whole parc.
- `avg_state_of_charge_pct` — how full the battery typically is in daily use. A
  customer habit, **not** a health measure. Never substitute it for
  `battery_soh_pct`.
- `top_failing_system` — the subsystem most often repaired; shown as a "watch
  area" hint, frequently null.
- `current_tenure_type` — how the customer holds the vehicle. Values are
  `owned`, `leased`, `subscription` (there is no `financed`).
- `make` is `Toyota` or `Lexus`; `powertrain` is `ice`, `hybrid`, `phev`, `bev`.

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
- **Genie space, created non-interactively** — none of this is documented, so it
  was established by probing the API. `databricks genie create-space
  WAREHOUSE_ID SERIALIZED_SPACE` (or `--json`) where `serialized_space` is a
  **JSON string** of an export proto. The only shape it accepts:
  ```json
  {
    "version": 2,
    "data_sources": {"tables": [{"identifier": "cat.sch.tbl",
                                 "description": ["..."]}]},
    "instructions": {"text_instructions": [{"content": ["line", "line"]}]}
  }
  ```
  Traps: `version` must be 1 or 2 (0 or absent fails); the table key is
  `identifier`, not `full_name`/`name`/`table_name`; `description` and `content`
  must be **arrays** of strings, never a bare string; and
  **`text_instructions` accepts at most ONE item**, so all guidance goes into a
  single entry's `content` array. There is no field for sample questions — the
  starter chips in the UI are ours, hardcoded in `App.tsx`.
  Delete with `databricks genie trash-space <id>`; list with `list-spaces`.
- **The app resource for a Genie space is `genie_space` with `name` +
  `space_id`** — not `id`. Getting that wrong makes `databricks apps deploy`
  print a bare `400 BAD_REQUEST` with an empty message while still reporting the
  deployment as SUCCEEDED, and the resource silently does not appear on the app.
  Always confirm with `databricks bundle validate` (it warns about the unknown
  field) and check `databricks apps get ... -o json` lists both resources.
- **The Genie plugin always runs as the signed-in user.** `injectRoutes` wraps
  every Genie route in `this.asUser(req)` — it is hard-coded in AppKit, with no
  config to run as the app service principal. Consequences: the app must declare
  `user_api_scopes: [dashboards.genie, sql]` in `databricks.yml`, or every
  question fails with *"Provided OAuth token does not have required scopes:
  genie"*; and the **end user**, not just the app SP, needs `CAN_RUN` on the
  space plus `SELECT` on the underlying table. The app SP's `CAN_RUN` (from the
  `genie_space` resource) is necessary but not sufficient on its own.
- **`user_api_scopes` is app configuration, not code**, so
  `databricks apps deploy` does **not** apply it — it uploads the bundle and
  restarts, leaving `user_api_scopes: None`. Run `databricks bundle deploy -t
  default` to push app config, then `databricks apps deploy` for the code, and
  verify with `databricks apps get ... -o json`. Changing scopes also means
  existing browser sessions hold a token minted without them: users must
  re-authenticate before the new scope appears.
- **To force a fresh app sign-in** (needed after any `user_api_scopes` change,
  since existing sessions hold a token minted without the new scope), send the
  user to **`<app-url>/.auth/sign_out`**. It is not linked in the UI. Only that
  exact path works — `/.auth/logout`, `/.auth/sign-out` and `/logout` are
  unhandled and merely bounce to the login screen without clearing the session,
  which looks like "I can't sign out". The tell when probing: the real route
  redirects to the app root, the fakes redirect to the OIDC `authorize` URL.
- `databricks apps deploy` **needs the app name when the shell's cwd is not the
  project** (background commands here sometimes reset cwd), otherwise it prints
  only its usage text and silently does nothing. Prefer
  `databricks apps deploy vehicle-priority -t default`.
- The **attendee's `me` token has no `genie` OAuth scope**, so
  `databricks-me genie ...` fails with "Provided OAuth token does not have
  required scopes: genie". This is a token-scope limit, not a permissions one —
  granting them `CAN_MANAGE` does not fix the CLI, but they can open the space
  in the browser UI, where their login carries full scopes.
- This workspace is **deleted when the workshop ends**. The Workspace sync is
  not a backup; keeping the project means pushing to an owned git remote or
  downloading the files.

## External Dependencies

- **Databricks SQL warehouse** `33fd07159711dafd` — every read; a cold warehouse
  is the usual cause of a slow first paint or the error state appearing.
- **Genie space** `01f1977486181572aee0093121896869` ("Parc Watch - ask about the
  parc") — backs the natural-language question box, registered with the AppKit
  `genie` plugin under the alias `parc`. Created entirely from the CLI; see the
  Genie notes below before editing it.
- **Unity Catalog** — `servco_02.parc_watch.vehicle360` (live source) cloned from
  `workshop_demo.automotive_mobility.vehicle360` (upstream, read-only).
- **Databricks Apps** — hosting, at the URL above.
- **npm** — `@databricks/appkit`, `@databricks/appkit-ui` (never pin or upgrade
  these by hand; the scaffold sets the matching pair), `lucide-react`,
  `tailwindcss`.
