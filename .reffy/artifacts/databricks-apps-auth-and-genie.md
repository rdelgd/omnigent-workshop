# Per-user auth and Genie on Databricks Apps — established by probing

Everything here was found empirically while building Parc Watch, because it is
either undocumented or documented in a way that does not match the behaviour.
Recorded so the next person does not repeat the same afternoon.

## Queries: the filename decides the identity

AppKit's analytics plugin picks the execution identity from the **filename**, not
from the call site:

| File | Runs as | Cache |
|---|---|---|
| `<key>.sql` | the app's service principal | shared across all users |
| `<key>.obo.sql` | the signed-in user | per user |

The `.obo` segment is stripped from the `queryKey`, so `recall_worklist.obo.sql`
is still `useAnalyticsQuery('recall_worklist', …)`. Renaming a query between the
two modes therefore needs **no UI change** — only `npm run typegen`.

Consequences of going per-user, which are the point but also the cost:

- Every user needs `SELECT` on the underlying table (plus `USE CATALOG` /
  `USE SCHEMA`) **in their own right**. A user without it sees the error state,
  not an empty list — worth designing that error state deliberately.
- The app SP's grants stop covering those queries entirely.
- The shared cache is gone, so each new user's first load pays its own warehouse
  round-trip. Irrelevant at small scale; measure it before assuming per-user
  everywhere is free on a heavy table with a wide audience.

The payoff: Unity Catalog row filters and column masks become the single
enforcement point, applying to queries, charts and Genie answers at once, with
no app code to keep in sync.

## Genie is always on-behalf-of, with no opt-out

AppKit's `genie()` plugin wraps **every** Genie route in `this.asUser(req)`
(`injectRoutes` in `@databricks/appkit/dist/plugins/genie/genie.js`). It is
hard-coded — there is no configuration to run Genie as the app's service
principal. So:

1. The app must declare `user_api_scopes: [dashboards.genie, sql]`, or every
   question fails with *"Provided OAuth token does not have required scopes:
   genie"*.
2. The `genie_space` app resource grants the app SP `CAN_RUN`, which is
   necessary but **not sufficient** — the end user also needs `CAN_RUN` on the
   space and `SELECT` on the underlying tables.

## Three traps in the deploy loop

These each cost real time because the failure is silent or misleading.

**1. `user_api_scopes` is app *config*, not code.** `databricks apps deploy`
uploads and restarts while leaving `user_api_scopes: None`. Run
`databricks bundle deploy -t <target>` for config, then `databricks apps deploy`
for code — and verify by reading `databricks apps get <app> -o json` rather than
trusting deploy output.

**2. Changing scopes does not upgrade existing sessions.** Every open browser
session keeps a token minted without the new scope, so OBO calls keep failing
even once the config is correct. A refresh does not fix it. Send users to
**`<app-url>/.auth/sign_out`** — that exact path only. `/.auth/logout`,
`/.auth/sign-out`, `/.auth/signout` and `/logout` are unhandled: they bounce to
the login screen *without* clearing the session, so the user re-lands still
holding the old pass and reports "I can't sign out". The tell when probing is
the redirect target — the real route goes to the app root, the fakes go to the
workspace `oidc/oauth2/v2.0/authorize` URL. There is no sign-out link in the UI.

**3. A wrong resource field reports SUCCEEDED and does nothing.** The Genie app
resource is `genie_space` with `name` + `space_id` — **not** `id`. Getting it
wrong makes `databricks apps deploy` print a bare `400 BAD_REQUEST` with an
empty message *while still reporting the deployment as SUCCEEDED*, and the
resource silently never attaches. `databricks bundle validate` catches it as an
unknown field, so run that first, then confirm the resource is really listed on
the app.

The general lesson from all three: **deploy output is not evidence.** Verify
against `databricks apps get … -o json`.

## Creating a Genie space non-interactively

`databricks genie create-space WAREHOUSE_ID SERIALIZED_SPACE` (or `--json`).
`serialized_space` is a **JSON string** of an export proto whose schema is
undocumented — the CLI help says to copy an example from `get-space`, which is
useless when no space exists yet. The shape that works:

```json
{
  "version": 2,
  "data_sources": {"tables": [{"identifier": "cat.sch.tbl",
                               "description": ["..."]}]},
  "instructions": {"text_instructions": [{"content": ["line", "line"]}]}
}
```

Each of these fails with a terse `Invalid serialized_space`:

- `version` must be 1 or 2 — omitting it gives *"ExportConverter supports
  versions 1 and 2, but got 0"*.
- The table key is `identifier`, not `full_name` / `name` / `table_name`.
- `description` and `content` must be **arrays** of strings, never bare strings.
- `text_instructions` accepts **at most one item**, so all guidance goes into a
  single entry's `content` array.
- There is no field for sample or starter questions — build those into the app UI
  yourself.

Cleanup: `databricks genie trash-space <id>`; enumerate with `list-spaces`.

### The instructions are the part that earns its keep

Writing the data's semantics into `text_instructions` is what stops Genie
answering confidently wrong. Worth verifying with the single riskiest question
you can think of, not an easy one.

For Parc Watch the risky question was *"what share of vehicles have a battery
below 80% health?"* — because `battery_soh_pct` is null for conventional
`hybrid` as well as `ice`, so a naive answer divides by all 250,000 rows.
With the semantics loaded, Genie generated `WHERE battery_soh_pct IS NOT NULL`
and stated that the answer covers only plug-in and electric vehicles. That
check is the acceptance test for a space's instructions.

## Identity note specific to this workshop

The attendee's `me` token carries no `genie` OAuth scope, so
`databricks-me genie …` fails with the same "required scopes" error. That is a
**token-scope** limit, not a permissions one — granting `CAN_MANAGE` does not
fix the CLI. They can still open the space in the browser, where their login
carries full scopes.
