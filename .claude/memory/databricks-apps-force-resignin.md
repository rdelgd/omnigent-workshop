---
name: databricks-apps-force-resignin
description: Forcing a fresh sign-in to a Databricks App requires the undocumented /.auth/sign_out path; similar-looking paths silently fail.
metadata: 
  node_type: memory
  type: reference
  originSessionId: 05c4b82b-88cf-468f-8cc9-800ffc32fd41
  modified: 2026-08-14T00:39:18.970Z
---

To make a Databricks Apps user re-authenticate, send them to
**`<app-url>/.auth/sign_out`**. There is no sign-out link in the app UI.

Only that exact path works. `/.auth/logout`, `/.auth/sign-out`, `/.auth/signout`
and `/logout` are unhandled — they bounce to the login screen *without* clearing
the session, so the user re-lands still holding the old pass and reports "I can't
sign out of the app". When probing paths, the real route redirects to the app
root; the fakes redirect to the workspace `oidc/oauth2/v2.0/authorize` URL.

**Why it comes up:** changing an app's `user_api_scopes` does not upgrade
sessions already issued. Every existing browser session keeps a token minted
without the new scope, so on-behalf-of calls keep failing (e.g. *"Provided OAuth
token does not have required scopes: genie"*) even though the app config is
correct. A plain page refresh does not fix it; a fresh sign-in does. An
incognito window works too, but users often can't or won't switch browsers.

Fallback if sign_out is unavailable: clear cookies for the app's hostname only.

Related: [[appkit-genie-runs-as-user]]
