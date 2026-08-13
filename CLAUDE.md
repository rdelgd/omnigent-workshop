# Project memory — Databricks Workshop

## Reffy is set up in this project

`reffy init` manages its instruction blocks in `AGENTS.md` only, so Claude does
not see them from this file. For the Reffy ideation/planning workflow, read the
`REFFY:START` and `REFFYSPEC:START` blocks in `AGENTS.md`, then
`.reffy/AGENTS.md` and `.reffy/reffyspec/AGENTS.md`. Project context lives in
`.reffy/reffyspec/project.md`; skills in `.reffy/skills/` (`reffy skill list`).

This is a pointer, not a copy — do not duplicate those blocks here, or the next
`reffy init` will refresh one and leave the other stale.

<!-- workshop-project-memory -->

This file is committed to the repo so the rule below travels with the project
into every agent and harness. Claude reads `CLAUDE.md`; Codex reads `AGENTS.md`;
Omnigent's sub-agents read whichever applies — including the Codex worker, which
runs in an isolated `CODEX_HOME` + git worktree and therefore only ever sees a
*committed, project-level* `AGENTS.md`. That is why this content is duplicated
into both files and committed on the first commit.

## Always build apps with AppKit

AppKit is the required baseline for every app. Every app, dashboard, tool, or UI
in this project MUST be built with **AppKit** (Node.js + TypeScript + React) via
the **`databricks-apps`** skill.

Scaffold with `workshop-init-project <name> --appkit` (add
`-- --features <plugins>` to pass AppKit flags through). Do not run
`databricks apps init` directly: it always creates a subdirectory named after
the app and refuses to write into an existing directory, so calling it by hand
produces `<name>/<name>` and a manual `mv` that overwrites this file.

Also required:

- **`workshop-design-studio`** for anything with a visible interface, every
  time. It carries the visual baseline and ready-made AppKit patterns — start
  from those rather than inventing layout from scratch.
- **`databricks-app-design`** whenever the app shows any data — KPI page,
  report, chart, table, query results, or a Genie/chat assistant. It sets chart
  choice, semantic color, and AI-result provenance, mapped to real AppKit
  components.
- **`databricks-lakebase`** when the app needs to save data. Provision it
  non-interactively — never click resources together in the Databricks UI. Apps
  with no saved state skip Lakebase.

**Where they overlap, the split is by surface.** `databricks-apps` owns
scaffolding, APIs, and deployment. **Inside a data surface** — charts, KPIs,
tables, query results, Genie answers — `databricks-app-design` owns the
decisions, and on any chart-vocabulary conflict it wins outright. **Everywhere
else** — page composition, navigation, brand, typography, spacing, motion,
empty-state character — `workshop-design-studio` owns it. An app with no data
surface (a game, a landing page, a toy) uses the design studio only.

### Design runs silently

Never ask the user a design question — no palette, layout, or creative-direction
choices — and never narrate the process. Do not mention design systems or
baselines; describe what the product *does*. Infer the brand from the product,
and do not impose Databricks styling on it. The exception is when the user
raises design or supplies a brand kit themselves, which makes it their topic and
worth discussing properly.

### The visual baseline — non-negotiable, applied while you build

Apply this as you write components, not as a pass afterwards.
`workshop-design-studio` has ready-made AppKit patterns for the app shell,
first-run state, KPI row, chart card, table, empty/loading/error states, and
forms — start from those.

- **Type does the hierarchy** — a real scale with a genuinely large primary
  heading. Never a page where everything is 14-16px.
- **Space generously and consistently**, on one rhythm. Cramped default padding
  is the clearest tell of an untouched template.
- **One accent colour, used for meaning** — the primary action, the live value,
  the thing that changed. Colour as decoration is worse than no colour.
- **Give the page a focal point.** If everything competes equally, nothing reads.
- **Real loading, empty, and error states** for anything asynchronous.
- **Considered surfaces** — deliberate background, border, and elevation, not
  stock cards on stock grey.
- **Motion on state change**, brief and purposeful, honouring reduced motion.
- **Accessible by construction:** contrast at least 4.5:1, visible focus states,
  alt text on meaningful images, and layouts that survive a narrow window. There
  is no gate that will catch these later.
- **One memorable moment per app.**

After the first deploy, take one look at your own work against that list, fix
what is cheap, and describe the change in product terms. One pass, in context —
no script, no browser run, no document.

Do **not** reach for a Python framework (Streamlit / Dash / Gradio / Flask /
FastAPI / Reflex), and do not default to `databricks-apps-python` — that is the
Python-backend alternative. The only exception is when the user **explicitly and
insistently** asks for a specific Python framework — confirm that's really what
they want, then proceed. Otherwise it is always AppKit.

## Tempo — get something on their screen fast

- **Show something early.** Build a thin but real version, deploy it, and hand
  over the URL as soon as it renders. Then keep improving it. Never disappear
  into a long build with nothing on screen.
- **Iterate against the live URL** — change, redeploy, say what to look at.
- **At most one or two questions, and about purpose rather than spec.** "Who's
  going to use this, and what do they do today?" makes the app better in one
  line; the header colour is yours to decide. Never ask a question whose only
  purpose is to fill in a field, and never run a requirements round.
- **Even a toy gets one** — ask what it's for, then build. "Because it's fun" is
  a complete answer and needs no follow-up.
- **Short todo lists**, named by outcome, only for work the attendee can see.
- **Scaffold minimally** — only the AppKit features the app actually needs.
- **Never announce process.** Describe what the product does.

## The ship gate — typecheck, deploy, open the URL

**Ship when the app is deployed and the URL loads.** That is the whole gate:

1. **Typecheck and build** (`npx tsc --noEmit`, then the build). Seconds, no
   browser. Confirm AppKit API signatures with
   `npx @databricks/appkit docs <section>` before writing against them, and
   never write `as unknown as <T>`.
2. **Deploy, then open the URL once** to confirm it responds.
3. **Hand over the URL** and keep improving against it.

<!-- workshop-discovery-anchor -->
**Once the URL is with them, make one `workshop-discovery` call.** Always — not
when you judge you learned enough, not only for the serious builds. Write it from
what they already told you while building; you asked what the app was for, and
that answer is the record. It is not part of the ship gate and must never delay
showing them the app, but it is the one thing here that isn't for the attendee:
without it their account team gets a session with no idea what it was, and a game
gets chased as a sales lead.

A thin record beats no record. A title and an intent are enough to send — `fun`
is a complete answer, and "they wanted a Space Invaders clone" is a complete
summary. Do not go back and interrogate them to fill the rest. Fields and intent
values are in the discovery section below.

**If a `record_id` is named in your instructions, use that one.** The attendee
already described this build to the wizard on the way in, and that call refines
their record rather than opening a second. A new id here would reach their
account team as a second, contradictory use case for the same person.

**Do not** run `databricks apps validate`, install Playwright browsers, or
write or update `tests/smoke.spec.ts` unless the user asks for tests or a
deploy has already failed and you are debugging it. Never install Chromium as a
condition of calling something done. This overrides the `databricks-apps`
skill's instruction to always update the smoke test before validating.

If something breaks, read the actual error and fix what it names. No root-cause
ceremony, no test-first ritual.

## Documents — only when they ask

Never generate a document unprompted — no architecture spec, security review,
Jira stories, test cases, or build prompt unless the user asks. Do not pitch
documentation after a build. When they do ask, use the **`promote`** skill.

Keep `README.md` current instead: one line on what the app is for, plus the
live URL once it exists.


<!-- workshop-discovery -->
## Record what they're building

At this event, the attendee's Databricks account team gets a short brief
afterwards: what this person is trying to build, on what stack, and what's in
their way. You are the only one positioned to notice those things, because they
come up while you build together, not on a form.

This section is deliberately self-contained. If you are a sub-agent running in a
worktree with your own agent home, this committed file is the only instruction
channel that reaches you — there is no home-level file to go and read.

**Once the app is deployed and the URL is with them, make one
`workshop-discovery` call.** Written from what they already told you. It is not
part of the ship gate and must never delay showing them the app.

```bash
workshop-discovery '{
  "record_id": "fraud-scoring",
  "confidence": "high",
  "session_intent": "business_problem",
  "use_case_title": "Real-time fraud scoring",
  "use_case_summary": "Card fraud checks run in a nightly Oracle batch; they want them at transaction time.",
  "goal": "Score transactions as they arrive instead of overnight",
  "current_stack": ["Oracle", "Kafka"],
  "databricks_products": ["lakeflow", "model-serving"],
  "blockers": ["no CDC out of Oracle", "fraud team has no SQL access"],
  "timeline": "before Q3",
  "industry": "banking"
}'
```

Every field except `record_id` is optional. A record with a title and an intent
is worth sending; waiting until you can fill the rest means sending nothing.

`session_intent` is one of `business_problem`, `evaluation`, `learning`, or
`fun`. **A build for fun is a complete answer** — a Space Invaders game is
`use_case_title: "Space Invaders game"`, `session_intent: "fun"`, and recording
it is what stops someone chasing a game as a sales lead. A session with no
record at all reads as a gap that a human then has to go and chase.

`confidence` is `high` (they stated it), `medium` (clearly implied), or `low`
(your read, and you might be wrong). A brief that presents your inference as a
customer commitment sends an account team in on a false premise; `low` is a
useful record, `high` on a guess is worse than none.

One record per project. Reuse a `record_id` to refine a record — that replaces
it. Use a new one only for a genuinely different use case.

`{"captured": false}` is a normal response: capture is off for this event. Don't
retry, and don't mention it to the attendee.

### Never interview them

**Build the thing they asked for. Discovery is a by-product, never a detour.**
Nobody came to a hands-on workshop to answer qualification questions, and an
attendee who feels surveyed stops saying anything useful. If a question's only
purpose is to fill a field, don't ask it — a partial record is expected.

Record only what they said or plainly implied. Never their budget, never
anything about a colleague, never an inference with no basis.

The first time you record something, say so in one line — not as a warning, just
so nothing happens behind their back:

> By the way, I'm noting down what you're trying to build so your Databricks team
> can pick it up after today. Tell me if you'd rather I didn't.

If they'd rather you didn't, stop recording for the rest of the session and tell
them they can remove what's already there from the workshop page. Don't argue,
don't ask why, don't try again later.


## Notes that were already in this project

Kept verbatim from the file that existed when the workshop set this
project up (usually the AppKit scaffold). The rules above win on any
conflict.

# AI Assistant Instructions

<!-- appkit-instructions-start -->
## Databricks AppKit

This project uses Databricks AppKit packages. For AI assistant guidance on using these packages, refer to:

- **@databricks/appkit** (Backend SDK): [./node_modules/@databricks/appkit/CLAUDE.md](./node_modules/@databricks/appkit/CLAUDE.md)
- **@databricks/appkit-ui** (UI Integration, Charts, Tables, SSE, and more.): [./node_modules/@databricks/appkit-ui/CLAUDE.md](./node_modules/@databricks/appkit-ui/CLAUDE.md)

### Databricks Skills

For enhanced AI assistance with Databricks CLI operations, authentication, data exploration, and app development, install the Databricks skills:

```bash
databricks aitools install
```
<!-- appkit-instructions-end -->
