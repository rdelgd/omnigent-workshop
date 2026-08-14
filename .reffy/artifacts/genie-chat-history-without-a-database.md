# Chat history for a Genie surface, without adding a database

Wanting "keep my previous chats" reads like a persistence feature, so the obvious
move is to provision a database and store transcripts. That would have been the
wrong instinct here: **Genie already stores the conversations server-side, per
user.** The app only has to remember which ones belong to this person.

Result: full history with no new infrastructure, no schema, and nothing to keep
in sync with Genie's own copy.

## What AppKit gives you, and what it withholds

`useGenieChat` returns `{ messages, status, conversationId, error, sendMessage,
reset, hasPreviousPage, isFetchingPreviousPage, fetchPreviousPage }`.

The genie plugin exposes exactly three routes:

| Route | Purpose |
|---|---|
| `POST /:alias/messages` | ask a question |
| `GET /:alias/conversations/:conversationId` | replay a conversation |
| `GET /:alias/conversations/:conversationId/messages/:messageId` | one message |

Two consequences that shape the whole design:

- **There is no "list conversations" route.** Genie can hand back any
  conversation you name, but it will not enumerate them. So the *list* has to
  live client-side even though the *content* does not.
- **`loadHistory` is internal.** It is not in the hook's return value, and the
  effect that calls it depends only on stable values — so it fires **once, on
  mount**, reading `?conversationId=` from the URL. There is no supported way to
  point a live hook at a different conversation.

## The mechanism: remount, don't mutate

Since history loads on mount from a URL param, reopening a conversation is:

1. Write the id into the URL (`history.replaceState`, matching what the hook
   does internally — plain search params, no router involved).
2. Force a remount by bumping a `key` on the component that calls the hook.

That is it. On mount the hook sees the param and replays the conversation, with
`status: 'loading-history'`. Trying to be cleverer — reaching into internals or
casting — buys nothing.

The same remount handles "Start again": delete the param, bump the key. The
hook's own `reset()` does the equivalent without a remount; going through one
path for both keeps all the state in the wrapper component instead of splitting
it.

Shape that falls out of this:

```
AskTheParc            owns the remembered list + the instance key
  └── ParcChat        keyed by instance; calls useGenieChat
```

`ParcChat` reports upward as soon as it has both a `conversationId` and a first
user message to name the entry by — and again as the count grows, so the list
stays ordered by recent activity rather than by when each chat started.

## Two details that matter more than they look

**Don't let the empty state flash.** While a conversation replays, `messages` is
briefly `[]`, so a naive `started = messages.length > 0` shows the starter
prompts for a beat before the history lands — it reads as though the click
failed. Treat `loading-history` as started, and give it a real skeleton.

**A remembered id can outlive the conversation.** The browser list and Genie's
store can drift; a stale id surfaces as `Failed to load conversation history.`
in the hook's `error`. The existing error state covers it, and per-entry removal
gives the user a way out.

## The honest limitation

The list lives in `localStorage`, which is **browser-local and not
identity-bound**. Nothing in AppKit exposes the signed-in user to the client —
no current-user route in any plugin — so the entries cannot be namespaced per
identity without adding one.

For this demo that is fine, and it is worth being precise about the actual
exposure. Two people sharing one browser profile would see each other's
question *titles*. They would **not** get the content: Genie conversations are
per-user server-side, and the app runs on-behalf-of, so opening someone else's
conversation id fails rather than leaking the transcript. Titles are the whole
of the leak.

If that mattered — a genuinely shared machine — the fix is a per-user server
route to hold the pointer list, keyed off the forwarded user token, not a
client-side workaround. Note that "Clear all" only forgets locally; Genie keeps
its own copy either way, which is worth saying plainly in a real product rather
than implying the chats were deleted.
