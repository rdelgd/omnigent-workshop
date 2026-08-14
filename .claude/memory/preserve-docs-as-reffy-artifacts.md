---
name: preserve-docs-as-reffy-artifacts
description: "User wants anything worth preserving written as a Reffy artifact under .reffy/artifacts/, not ad-hoc markdown."
metadata: 
  node_type: memory
  type: feedback
  originSessionId: 05c4b82b-88cf-468f-8cc9-800ffc32fd41
  modified: 2026-08-14T00:59:24.833Z
---

When something needs to be preserved in documentation, **create or add to a
Reffy artifact** — a kebab-case markdown file under `.reffy/artifacts/`, then
`reffy reindex && reffy validate` to register it in `.reffy/manifest.json`.
Stated as a standing rule ("from here on out"), not a one-off. Scope is
insights, patterns and ideas surfaced while working together.

**Ideation layer only.** The user knows the full reffyspec conventions and has
chosen not to use the planning layer in this demo workspace — do not create
specs or changes, and do not suggest promoting artifacts into them.

**Why:** the artifact layer is indexed and enumerable (`reffy summarize`), so
knowledge stays findable by later sessions and other agents. Notes written into
whatever file was open at the time get lost — the same finding ends up half in a
README, half in project context, half in nothing.

**How to apply:** default to an artifact for findings, hard-won platform
knowledge, and anything established by probing an undocumented API. Keep
`README.md` as short repo orientation (what it is, live URL, how to run) rather
than a findings dump. `.reffy/reffyspec/project.md` still holds project
conventions and domain context; artifacts hold discoveries.

The `create-artifact` skill in `.reffy/skills/` documents the flow, and warns
against duplicating full spec/proposal content into artifacts — keep them
exploratory and factual.

Related: [[appkit-genie-runs-as-user]], [[genie-create-space-payload]],
[[databricks-apps-force-resignin]]
