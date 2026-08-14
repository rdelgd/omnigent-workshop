# A self-documenting app: one registry, two surfaces

Asked for "a docs page plus a Command-K search that renders all the useful
functions of the app", the obvious build is two things: write the documentation,
then separately list commands in a palette. That is the version that rots. Within
a few changes the palette offers something the docs never mention, the docs
describe a button that moved, and neither is trustworthy — which is worse than
having no docs, because people stop checking.

The alternative is to make the documentation and the command list **the same
object**, rendered twice.

## The shape

```
types.ts        Lane, Marque, Route, GuideAction — the shared vocabulary
guide.tsx       GUIDE: GuideTopic[] — the app describing itself
DocsPage.tsx    renders GUIDE as prose
CommandPalette  renders GUIDE's entries as runnable commands
App.tsx         runAction(action) — the only thing that touches state
```

A topic carries the prose (`summary`, `notes`) and a list of `entries`. An entry
is one thing the app can do: label, one-line blurb, search keywords, and an
action. The docs page renders entries as "Try it" cards under the section that
explains them; the palette renders the same entries as command items. Add a
capability once and it lands in both, or in neither.

`types.ts` exists solely to break the import cycle — the page needs the guide's
route type, the guide needs the page's domain types. It imports from neither.

## Actions as data, not callbacks

The tempting signature is `action: () => void`, injected from the component tree.
It works and it poisons the registry: the "description of the app" now needs a
live `setState` in scope, so it cannot be a module constant, cannot be rendered by
two components independently, and cannot be read without running the app.

Keep it a discriminated union instead:

```ts
type GuideAction =
  | { kind: 'lane'; lane: Lane }
  | { kind: 'marque'; marque: Marque }
  | { kind: 'ask'; question: string }
  | { kind: 'view'; view: View }
  | { kind: 'topic'; topic: string }
  | { kind: 'focus'; target: 'headline' | 'worklists' | 'ask' };
```

One `runAction` switch in the owning component interprets them. Two payoffs
beyond tidiness: the registry stays a module-level constant that any surface can
render, and keying the icon map as `Record<GuideAction['kind'], LucideIcon>` makes
a missing icon for a new action kind a **type error** rather than an
`undefined` component at runtime.

`focus` is worth calling out as a distinct kind. "Take me to the question box" is
not the same as "show me the docs section about the question box", and collapsing
them into one `topic` action makes the most-used entry in the palette do the wrong
thing.

## Routing without a router

Two views, no router, no new dependency: put the view in the **URL hash** and
treat it as the only source of truth.

```
#docs            the guide
#docs/glossary   the guide, scrolled to a section
(no hash)        the app
```

`readRoute()` parses it, `navigate()` does `pushState` + `setRoute`, and listeners
on `hashchange` **and** `popstate` follow the back button. Deep links work for
free, which matters more than it sounds: "read the bit about battery health" is a
link you can paste to a colleague.

One non-obvious bit. Navigation needs to trigger a scroll, but navigating to the
page you are already on does not change the route object, so a `useEffect` on
`route` alone never fires. Keep a `navTick` counter that every navigation bumps,
and depend on that. The scroll target itself goes in a ref that the effect reads
and clears, so it does not become another state dependency:

```tsx
const target = pendingScroll.current ?? (route.topic ? `topic-${route.topic}` : null);
pendingScroll.current = null;
if (target) scrollToId(target); else window.scrollTo({ top: 0 });
```

Effects run after commit, so the element exists by the time it looks — no
`requestAnimationFrame` needed.

## Firing a chat question from outside the chat

The palette can ask the analyst a question, but `useGenieChat` lives inside the
chat component and its `sendMessage` is not reachable from the shell. Passing a
plain string down does not work either: asking the *same* question twice is a
no-op, because the prop never changes.

Pass `{ text, nonce }` and have the receiver track the last nonce it handled in a
ref. That fires exactly once per request, survives unrelated re-renders, and
needs no "consumed" callback back up the tree.

## What made the docs worth reading

Two decisions did more for quality than the layout did:

- **Write it for the person who opens the app on a Monday, not for the
  developer.** The valuable sections turned out to be the ones explaining *what
  the numbers mean* and *what to do when something looks wrong* — not a tour of
  the buttons, which the buttons already do.
- **Document the traps, prominently.** The field that is null for petrol *and*
  conventional hybrids is the one that produces confidently wrong percentages, so
  it gets a paragraph rather than a row in a table. Domain semantics that already
  live in the Genie space instructions belong in the human-facing docs too — same
  fact, two audiences.

## Keyboard details that are easy to get wrong

- Bind `⌘K` **and** `Ctrl K`, and label it per platform (`navigator.userAgent`) —
  showing `⌘` to a Windows user reads as broken.
- Guard single-key shortcuts (`?`) against firing while someone is typing: check
  `INPUT` / `TEXTAREA` / `isContentEditable` / `role="combobox"` on the event
  target. Without it, `?` in the question box navigates away mid-sentence.
- AppKit's `CommandDialog` already renders an `sr-only` `DialogTitle` and
  description from its `title` / `description` props, so no separate a11y label is
  needed.
- cmdk's `keywords` prop on `CommandItem` widens matching beyond the visible
  label — the reason "ev" and "range" find the battery list.
