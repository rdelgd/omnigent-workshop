/**
 * The vocabulary shared between the parc page and the guide.
 *
 * These live apart from both so the guide can describe (and run) the app's
 * functions without importing the page, and the page can route to the guide
 * without importing it back.
 */

export const MARQUES = ['All', 'Toyota', 'Lexus'] as const;
export type Marque = (typeof MARQUES)[number];

export type Lane = 'recalls' | 'service' | 'battery';

export type View = 'parc' | 'docs';

export type Route = { view: View; topic: string | null };

/**
 * Everything the command palette and the guide can trigger, as data rather than
 * callbacks — so the registry in `guide.tsx` stays a plain description of the
 * app and `App` keeps sole ownership of the state each action touches.
 */
export type GuideAction =
  | { kind: 'lane'; lane: Lane }
  | { kind: 'marque'; marque: Marque }
  | { kind: 'ask'; question: string }
  | { kind: 'view'; view: View }
  | { kind: 'topic'; topic: string }
  /** Go to the parc page and put the reader in front of a live part of it. */
  | { kind: 'focus'; target: 'headline' | 'worklists' | 'ask' };

/** A question waiting to be handed to the analyst; the nonce lets the same one fire twice. */
export type PendingQuestion = { text: string; nonce: number };

export const SOURCE_TABLE = 'servco_02.parc_watch.vehicle360';

export const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);

/** ⌘K on a Mac, Ctrl K everywhere else. */
export const MOD_KEY = isMac ? '⌘' : 'Ctrl';

export function scrollToId(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}
