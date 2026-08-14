import { useEffect, useRef, useState } from 'react';
import { Button, Separator } from '@databricks/appkit-ui/react';
import { ArrowRight, ArrowUpRight, Search } from 'lucide-react';
import { GUIDE, ENTRY_ICONS } from './guide';
import type { GuideEntry } from './guide';
import { MOD_KEY, scrollToId } from './types';
import type { GuideAction } from './types';

export function DocsPage({
  onRun,
  onOpenPalette,
}: {
  onRun: (action: GuideAction) => void;
  onOpenPalette: () => void;
}) {
  const active = useActiveTopic();

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 lg:px-8 lg:py-14">
      <DocsHero onOpenPalette={onOpenPalette} />

      <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
        <TopicNav active={active} />

        <div className="min-w-0 space-y-20 lg:space-y-24">
          {GUIDE.map((topic) => (
            <section key={topic.id} id={`topic-${topic.id}`} className="scroll-mt-28">
              <div className="flex items-center gap-3">
                <topic.icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {topic.tagline}
                </p>
              </div>

              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
                {topic.title}
              </h2>

              <div className="mt-6 max-w-prose space-y-4 text-base leading-relaxed text-muted-foreground [&_strong]:text-foreground">
                {topic.summary}
              </div>

              {topic.notes && <div className="mt-8">{topic.notes}</div>}

              {topic.entries.length > 0 && (
                <div className="mt-10">
                  <Separator />
                  <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    Try it
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {topic.entries.map((entry) => (
                      <EntryButton key={entry.id} entry={entry} onRun={onRun} />
                    ))}
                  </div>
                </div>
              )}
            </section>
          ))}

          <footer className="border-t border-border pt-8">
            <p className="text-sm leading-relaxed text-muted-foreground">
              This guide is generated from the app itself — every function listed here is one the
              page can actually run, so the two cannot drift apart.
            </p>
            <Button variant="outline" size="sm" className="mt-5" onClick={() => onRun({ kind: 'view', view: 'parc' })}>
              Back to the priority lists
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </footer>
        </div>
      </div>
    </div>
  );
}

function DocsHero({ onOpenPalette }: { onOpenPalette: () => void }) {
  return (
    <div className="deep-panel overflow-hidden rounded-2xl px-8 py-12 sm:px-12 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] deep-muted">
        Parc Watch · guide
      </p>

      <h1 className="rise-in mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
        Everything this page can do, and what the numbers mean.
      </h1>

      <p className="mt-6 max-w-2xl text-lg leading-relaxed deep-muted">
        Written for whoever opens Parc Watch on a Monday morning. Start with the search box — it
        lists every function of the app and runs it for you.
      </p>

      <button
        type="button"
        onClick={onOpenPalette}
        className={[
          'mt-10 flex w-full max-w-lg items-center gap-3 rounded-xl border deep-divider',
          'bg-white/5 px-5 py-4 text-left transition-colors hover:bg-white/10',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70',
          'motion-reduce:transition-none',
        ].join(' ')}
      >
        <Search className="size-5 shrink-0 deep-muted" aria-hidden="true" />
        <span className="flex-1 text-base deep-muted">Search everything this app can do…</span>
        <span className="flex shrink-0 gap-1">
          {[MOD_KEY, 'K'].map((key) => (
            <kbd
              key={key}
              className="min-w-7 rounded-md border deep-divider bg-white/10 px-2 py-1 text-center font-sans text-xs font-medium"
            >
              {key}
            </kbd>
          ))}
        </span>
      </button>
    </div>
  );
}

function TopicNav({ active }: { active: string | null }) {
  return (
    <nav aria-label="Guide contents" className="lg:sticky lg:top-24 lg:self-start">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Contents
      </p>

      <ul className="mt-4 space-y-1 border-l border-border">
        {GUIDE.map((topic) => {
          const current = active === topic.id;
          return (
            <li key={topic.id}>
              <button
                type="button"
                onClick={() => scrollToId(`topic-${topic.id}`)}
                aria-current={current ? 'true' : undefined}
                className={[
                  '-ml-px flex w-full items-center gap-2 border-l-2 py-2 pl-4 text-left',
                  'text-sm leading-snug transition-colors focus-visible:outline-none',
                  'focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none',
                  current
                    ? 'border-primary font-medium text-foreground'
                    : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
                ].join(' ')}
              >
                {topic.title}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function EntryButton({
  entry,
  onRun,
}: {
  entry: GuideEntry;
  onRun: (action: GuideAction) => void;
}) {
  const { action } = entry;
  if (!action) return null;
  const Icon = ENTRY_ICONS[action.kind];

  return (
    <button
      type="button"
      onClick={() => onRun(action)}
      className={[
        'group flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-left',
        'transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        'focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'motion-reduce:transition-none motion-reduce:hover:translate-y-0',
      ].join(' ')}
    >
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium leading-snug">{entry.label}</span>
        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
          {entry.blurb}
        </span>
      </span>
      <ArrowUpRight
        className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
        aria-hidden="true"
      />
    </button>
  );
}

/**
 * Highlights the section you are reading. Tracks the topmost heading that has
 * crossed into the upper third of the window, which behaves better than
 * "whatever is intersecting" when a short section sits between two long ones.
 */
function useActiveTopic(): string | null {
  const [active, setActive] = useState<string | null>(GUIDE[0]?.id ?? null);
  const seen = useRef(new Map<string, boolean>());

  useEffect(() => {
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          const id = record.target.id.replace(/^topic-/, '');
          seen.current.set(id, record.isIntersecting);
        }

        const visible = GUIDE.find((topic) => seen.current.get(topic.id));
        if (visible) setActive(visible.id);
      },
      { rootMargin: '-88px 0px -66% 0px' },
    );

    for (const topic of GUIDE) {
      const node = document.getElementById(`topic-${topic.id}`);
      if (node) observer.observe(node);
    }

    return () => observer.disconnect();
  }, []);

  return active;
}
