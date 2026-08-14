# omnigent-workshop

An export of a Databricks workshop workspace: two projects built during the
session, plus the agent configuration and skills library they were built with.

The workspace this came from was deleted when the workshop ended, so this
repository is the surviving copy.

## What's here

| Path | What it is |
|------|-----------|
| `projects/vehicle-priority` | **Parc Watch** — a Databricks App over a 250,000-vehicle fleet: which owners to contact first, plus a Genie-backed analyst and a self-documenting guide page. Full commit history preserved. |
| `projects/skillshelf` | A second workshop project. |
| `.claude/skills` | The Databricks agent skills library used during the build. |
| `.claude/memory` | Notes kept across sessions — undocumented API shapes and traps worth remembering. |
| `.claude/CLAUDE.md` | The agent instructions that governed the session. |
| `.codex`, `.githooks`, `.workshop` | Workshop tooling: the commit hook that synced work to the Databricks Workspace, and related config. |

**Start with `projects/vehicle-priority`.** Its
[`.reffy/artifacts/`](projects/vehicle-priority/.reffy/artifacts) is the most
reusable part of this repository — write-ups of things that cost real time to
work out, most of them undocumented:

- **how the app was actually built** — the session record: what order things
  happened in, the three consecutive auth failures, and what I'd do differently
- creating and safely editing a Genie space from the CLI
- how per-user (on-behalf-of) auth actually resolves in a Databricks App, and
  which grants each identity needs
- controlling what a Genie answer renders
- building a self-documenting app from a single capability registry

`projects/vehicle-priority/.reffy/reffyspec/project.md` is the project's full
context document: stack, conventions, data semantics, and every constraint the
build ran into.

## A note on the history

Each project was its own git repository in the workshop. They were grafted in
with `git subtree`, so **every original commit is present** — `git log` shows all
of them. One quirk: because those commits were authored with paths at their own
repository root, `git log -- projects/vehicle-priority` won't traverse into them.
Use plain `git log`, or `git log --follow <file>`, to see a file's real history.

## Not in here

- **Credentials.** Tokens, the Databricks CLI config, and the SSH key used to
  push this were all left out, and `.gitignore` keeps them out.
- **Raw session transcripts.** The working sessions are recorded instead as
  [`how-parc-watch-was-built.md`](projects/vehicle-priority/.reffy/artifacts/how-parc-watch-was-built.md)
  — the same history, curated and readable, rather than megabytes of JSON log.
- **Caches and `node_modules`** — about 1 GB of it. Run `npm install` in a
  project to restore.

## Running the app project

```bash
cd projects/vehicle-priority
npm install
npm run dev
```

It needs a Databricks workspace with a SQL warehouse, the vehicle table, and a
Genie space — see that project's `README.md` and `project.md` for what to point
it at.
