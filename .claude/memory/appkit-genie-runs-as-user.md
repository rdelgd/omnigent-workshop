---
name: appkit-genie-runs-as-user
description: "AppKit's genie plugin always runs on-behalf-of the signed-in user, so the app needs user_api_scopes and bundle deploy to apply them."
metadata: 
  node_type: memory
  type: reference
  originSessionId: 05c4b82b-88cf-468f-8cc9-800ffc32fd41
  modified: 2026-08-14T00:39:31.939Z
---

AppKit's `genie()` plugin wraps **every** Genie HTTP route in `this.asUser(req)`
(`injectRoutes` in `@databricks/appkit/dist/plugins/genie/genie.js`). This is
hard-coded — there is no config to make Genie run as the app's service
principal. Two consequences that are easy to miss:

1. The app must declare `user_api_scopes: [dashboards.genie, sql]` in
   `databricks.yml`, or every question fails with *"Provided OAuth token does not
   have required scopes: genie"*. The `genie_space` app resource grants the app
   SP `CAN_RUN`, which is necessary but **not sufficient** — the end user also
   needs `CAN_RUN` on the space and `SELECT` on the underlying tables.
2. `user_api_scopes` is app *configuration*, not code, so
   **`databricks apps deploy` does not apply it** — it uploads and restarts while
   leaving `user_api_scopes: None`. Run `databricks bundle deploy -t <target>`
   for config, then `databricks apps deploy` for code, and verify by reading
   `databricks apps get <app> -o json` rather than trusting deploy output.

After changing scopes, existing sessions still hold a pre-scope token — see
[[databricks-apps-force-resignin]].

Creating a Genie space non-interactively is also undocumented — see
[[genie-create-space-payload]].
