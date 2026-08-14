# Parc Watch

Who to contact next across a 250,000-vehicle Toyota & Lexus parc: open safety
recalls, overdue services, and batteries losing capacity — each as a worklist
you can sort and work down.

Plus an **Ask about the parc** box: plain-English questions answered over the
same records, with the query shown behind each answer.

Reads `servco_02.parc_watch.vehicle360` — a deep clone of
`workshop_demo.automotive_mobility.vehicle360`, one row per VIN.

- **Live app:** https://vehicle-priority-7474651940795633.aws.databricksapps.com
- **Genie space:** `01f1977486181572aee0093121896869` — "Parc Watch - ask about the parc"
- **Stack:** Databricks AppKit (TypeScript + React), analytics + genie plugins over a SQL warehouse

## Everything runs as the signed-in user

Kept as a reference implementation of per-user auth, so Unity Catalog row
filters and column masks are enforced by the data layer rather than by app code:

- **Queries** — every file in `config/queries/` is named `<key>.obo.sql`. That
  suffix, not the call site, is what makes AppKit execute it as the user
  (`<key>.sql` would run as the app's service principal with a shared cache).
  The `.obo` segment is stripped from the `queryKey`, so the React side is
  unchanged; a rename only needs `npm run typegen`.
- **Genie** — on-behalf-of always, hard-coded in AppKit's genie plugin.
- **Both** require `user_api_scopes: [dashboards.genie, sql]` on the app, which
  is app *config*: `databricks bundle deploy` applies it, `databricks apps
  deploy` does not.

So each user needs `SELECT` on the vehicle table in their own right — without it
they get the error state, not an empty list. After changing scopes, send users to
`<app-url>/.auth/sign_out`; existing sessions hold a token minted without them.

## Develop

```bash
npm run dev        # http://localhost:8000
npm run typecheck
databricks apps deploy -t default
```
