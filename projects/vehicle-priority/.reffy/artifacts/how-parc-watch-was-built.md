# How Parc Watch was built — the session record

A record of the working session that produced this app, reconstructed from the
session transcripts and the commit history. It exists because the four other
artifacts here capture *conclusions* — the API shapes, the traps, the patterns —
and lose the thing that is often more useful to the next person: **what order it
happened in, and which turns were wrong.**

Total elapsed build time was a little over five hours, most of it in two pushes.

## The arc

| Time | What happened |
|------|----------------|
| 20:49 | Scaffold. AppKit project, workshop project memory committed. |
| 20:55 | First working version: three priority lists over `vehicle360`, deployed. |
| 20:56 | `bundle deploy` fails — two CLI profiles match the workspace host. Pin `profile: DEFAULT`. |
| 20:58 | App can't read the source table. The demo catalog is read-only and the app's service principal can't be granted there — `DEEP CLONE` into a writable catalog. |
| 21:50 | Recalls-by-model chart moved full width below the list. |
| 21:56 | *"What does 'parc' stand for?"* — a gloss added under the wordmark. |
| 22:02 | Reffy set up; project context written down. |
| 00:14 | Genie-backed question box added. |
| 00:15–00:27 | Three consecutive auth failures, each with a different cause. See below. |
| 00:40 | The sign-out route found by probing, after the app appeared to have no way to sign out. |
| 00:47 | **Every query switched to on-behalf-of.** The turning point. |
| 01:06 | Previous chats kept when a conversation is restarted. |
| 01:33 | Genie answers restricted to prose, SQL and tables — no charts. |
| 02:01 | The docs page and the ⌘K palette. |
| 02:07 | One polish pass against the live page. |

## The decision that shaped everything else

The app was built as a normal dashboard. Then, after fixing a sign-in problem,
the user said:

> *"that's good because if this was a real app that I was sharing internally I
> would also want each user to use OBO auth process"*

and, when offered the change:

> *"let's do it. I'm not planning on rolling this demo app out as is, but just to
> have it as a good reference implementation"*

That reframed the project. Every SQL file was renamed to `.obo.sql` so it runs as
the signed-in user, which means Unity Catalog row filters and column masks apply
per person instead of being re-implemented in app code. It also means **each end
user needs `SELECT` in their own right** — the app's service principal grants no
longer cover the worklists.

The general lesson: *"a reference implementation"* is a real requirement, not a
disclaimer. It justified per-user auth, and later it justified the docs page and
this file. A demo optimised for the demo would have kept the shared service
principal and skipped both.

## Three auth failures in thirteen minutes

Worth reading as a sequence, because each looked like the previous one and none
had the same cause. Details are in
[`databricks-apps-auth-and-genie.md`](databricks-apps-auth-and-genie.md).

1. **The Genie space resource silently didn't attach.** The field is `space_id`
   under a `genie_space` resource, not `id`. The wrong key produced a bare
   `400 BAD_REQUEST` with an empty message *while still reporting the deployment
   as SUCCEEDED*. Nothing on the app, no error to read.
2. **`Provided OAuth token does not have required scopes: genie`.** AppKit's
   Genie plugin always runs as the signed-in user — hard-coded, no config to
   change it — so the app must declare `user_api_scopes`. That is app
   *configuration*, so `apps deploy` doesn't apply it; it needs `bundle deploy`
   first. **Both commands, in that order, every time.**
3. **The scope was live and it still failed** — the browser session held a token
   minted before the scope existed. That needed a fresh sign-in, which led
   straight into the next problem.

## Two things that were only found by probing

Neither is documented anywhere.

- **Signing out.** The user said plainly: *"I can't sign out of my session on the
  app."* There is no sign-out link in the UI, and `/.auth/logout`, `/.auth/sign-out`
  and `/logout` all bounce to the login screen without clearing anything — which
  looks exactly like a broken sign-out. Only **`/.auth/sign_out`** works. The tell
  when probing: the real route redirects to the app root, the fakes redirect to the
  OIDC `authorize` URL.
- **Creating a Genie space from the CLI.** The `serialized_space` payload shape
  was established by trial and error. `version` must be 1 or 2; the table key is
  `identifier`, not `full_name`; `description` and `content` must be arrays;
  `text_instructions` accepts **at most one** item. See
  [`genie-create-space-payload`](databricks-apps-auth-and-genie.md).

## Two failures that were the toolchain lying, not the code

Both cost a deploy cycle and both are recorded in
[`controlling-what-a-genie-answer-renders.md`](controlling-what-a-genie-answer-renders.md).

- **"I refreshed and asked another question but I'm not seeing the new UI."** The
  code had been committed and `apps deploy` had reported success — but `apps deploy`
  only restarts from *already-uploaded* files. Without a `bundle deploy` first it
  cheerfully redeploys the previous build and calls it a success. The same
  both-commands rule as the scopes problem, arrived at from the opposite direction.
- **A typecheck-clean build that failed to build.** `TERMINAL_STATUSES` is declared
  in AppKit's `.d.ts` but never re-exported from the bundle, so `tsc` passed and
  Rollup failed on `[MISSING_EXPORT]`. Generalised: **an AppKit `.d.ts` export is
  not proof of a runtime export.** Every later value import was checked against
  the runtime barrel before being written.

## What the user asked for, in their words

The requests that changed the shape of the app, rather than its content:

- *"whenever anything needs to be preserved in documentation, please either create
  or add to a reffy artifact"* — and then, importantly, a scope on it: *"I just
  want to use the ideation layer of reffy to keep any insights, patterns and ideas
  we surface"*. Artifacts only; no specs, no change process. This directory is the
  result.
- *"keep a history of previous chats after a user clicks 'start again'"* — solved
  without a database. See
  [`genie-chat-history-without-a-database.md`](genie-chat-history-without-a-database.md).
- *"only return natural language responses, SQL and tables. No need for any graphs"* —
  which turned out to need both a client-side change and a space-instruction change,
  because otherwise the prose still says "as the chart shows".
- *"a self documented application ... a command-k search [that] renders all the
  useful functions of the app"* — built from a single registry so the docs and the
  commands cannot drift apart. See
  [`self-documenting-app-from-one-registry.md`](self-documenting-app-from-one-registry.md).

## What I would do differently

- **Establish the auth model before building the data layer.** Switching five
  queries to on-behalf-of was cheap; discovering afterwards which identity needed
  which grant was not. Decide who the queries run as on the first day.
- **Run `bundle deploy` and `apps deploy` as one habit from the start.** Two
  separate incidents, hours apart, both explained by the split between them.
- **Check a runtime export before importing a value**, regardless of what the
  types say. One `node -e` check is faster than a failed build.
- **Write the domain traps down early.** The battery-health null semantics —
  blank for petrol *and* conventional hybrids, so ~19,000 rows of 250,000 — had
  to be re-explained to the Genie space, to the SQL, and to the docs page. One
  fact, three audiences; it should have been written once, first.
