---
name: genie-create-space-payload
description: "The undocumented serialized_space payload shape for creating a Genie space from the CLI, and its traps."
metadata: 
  node_type: memory
  type: reference
  originSessionId: 05c4b82b-88cf-468f-8cc9-800ffc32fd41
  modified: 2026-08-14T00:39:45.952Z
---

`databricks genie create-space WAREHOUSE_ID SERIALIZED_SPACE` (or `--json`)
creates a Genie space non-interactively — no UI clicking needed. The
`serialized_space` field is a **JSON string** of an export proto whose schema is
undocumented; the CLI help only says to copy an example from `get-space`, which
is useless when no space exists yet. The shape that works:

```json
{
  "version": 2,
  "data_sources": {"tables": [{"identifier": "cat.sch.tbl",
                               "description": ["..."]}]},
  "instructions": {"text_instructions": [{"content": ["line", "line"]}]}
}
```

Traps, each of which fails with a terse `Invalid serialized_space` error:

- `version` must be 1 or 2; omitting it yields *"ExportConverter supports
  versions 1 and 2, but got 0"*.
- The table key is `identifier` — not `full_name`, `name`, or `table_name`.
- `description` and `content` must be **arrays** of strings, never a bare string.
- **`text_instructions` accepts at most ONE item**, so all guidance must go into
  a single entry's `content` array.
- There is no field for sample/starter questions — build those into the app UI.

Also: the app resource type is `genie_space` with `name` + `space_id` (not `id`).
Getting it wrong makes `databricks apps deploy` print a bare `400 BAD_REQUEST`
with an empty message *while still reporting SUCCEEDED*, and the resource
silently never attaches. `databricks bundle validate` catches it as an unknown
field, so run that first.

Cleanup: `databricks genie trash-space <id>`; enumerate with `list-spaces`.

Related: [[appkit-genie-runs-as-user]]
