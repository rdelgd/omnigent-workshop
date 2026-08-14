# The charts in a Genie answer are the app's, not Genie's

"Tell Genie to stop returning graphs" is a reasonable request that cannot be
satisfied where it sounds like it should be, because **Genie never returns a
chart.** It returns prose, SQL, and a result set. The chart is invented in the
browser.

Worth establishing this before editing anything: the instinct is to write a
"no charts please" instruction into the space, redeploy nothing, and wonder why
the graphs are still there.

## Where the charts actually come from

`GenieChatMessage` renders each entry in `message.queryResults` through
`GenieQueryVisualization`, which:

1. calls `inferChartType` / `getCompatibleChartTypes` on the result's column
   types, and
2. renders `Tabs` with **Chart selected by default** and Table behind it.

It is entirely client-side inference over the column shapes. There is **no prop
to disable it** — not on `GenieChat`, not on `GenieChatMessageList`, not on
`GenieChatMessage`.

## The way out: keep the bubble, empty the results

Dropping to a hand-rolled message list loses the parts of `GenieChatMessage`
worth keeping — markdown answer body, the collapsible generated SQL, the status
and error handling. Rewriting those to remove a chart is a bad trade.

Instead, hand the component a message whose `queryResults` is an empty `Map`, and
render the real results yourself underneath:

```tsx
<GenieChatMessage message={{ ...message, queryResults: EMPTY_QUERY_RESULTS }} />
{[...message.queryResults.entries()].map(([id, result]) => (
  <ResultTable key={id} result={result} />
))}
```

`transformGenieData(result)` — exported and stable — gives `{ columns, rows }`
with a `category` per column (`numeric` / `temporal` / …), which is enough to
right-align figures and format nulls. Hoist the empty Map to module scope so it
is not a fresh identity on every render.

Replacing `GenieChatMessageList` means re-implementing its three behaviours,
which are small but not zero: scroll-to-bottom on new messages (query the
viewport by `[data-slot="scroll-area-viewport"]`), filtering unstarted assistant
messages, and the "working on it" spinner while the last assistant message is
streaming with no content yet.

## Two traps in that swap

**`TERMINAL_STATUSES` typechecks and then fails the build.** It is declared in
`react/index.d.ts` and exported from `dist/react/genie/types.js`, but the bundled
`dist/react/index.js` barrel never re-exports the value. So `tsc -b` passes and
`vite build` dies with `[MISSING_EXPORT] "TERMINAL_STATUSES" is not exported by
node_modules/@databricks/appkit-ui/dist/react/index.js`. It is
`new Set(['COMPLETED', 'FAILED'])` — copy it locally rather than deep-importing
into `dist`, which would break on any package update.

The general lesson: **an AppKit `.d.ts` export is not proof of a runtime export.**
Typecheck alone does not clear the gate for a new value import; run the build.

**Cap the rows.** Genie result sets are not paged for you the way `DataTable` is.
Slice to a limit and say what was dropped — a truncated table that looks complete
is worse than one that admits it.

## What the space instruction is still for

Changing the app removes the charts; it does not stop Genie *writing as though*
one were there. Answers that say "as the chart shows" or "the trend is visible
above" now refer to nothing.

So it is both halves: suppress the render in the app, and add an output-format
instruction to the space telling it to answer in prose plus a table and never to
describe or offer a visualisation. Neither half is sufficient alone, and the
instruction half is the one that is easy to forget because its effect is invisible
until someone reads an answer closely.
