import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@databricks/appkit-ui/react';
import { BookOpen } from 'lucide-react';
import { GUIDE, ENTRY_ICONS } from './guide';
import type { GuideAction } from './types';

/**
 * Every function of the app, searchable.
 *
 * The contents come from `GUIDE`, the same registry the docs page renders, so a
 * capability cannot appear in one and be missing from the other.
 */
export function CommandPalette({
  open,
  onOpenChange,
  onRun,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRun: (action: GuideAction) => void;
}) {
  const run = (action: GuideAction) => {
    onOpenChange(false);
    onRun(action);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search Parc Watch"
      description="Search every function of the app and run it."
      className="sm:max-w-2xl"
    >
      <CommandInput placeholder="Search everything this app can do…" />

      <CommandList className="max-h-[26rem]">
        <CommandEmpty>
          <p className="text-sm font-medium">Nothing matches that.</p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Try “recall”, “battery” or “overdue” — or ask the analyst instead, which takes a
            question in your own words.
          </p>
        </CommandEmpty>

        {GUIDE.map((topic) => (
          <CommandGroup key={topic.id} heading={topic.title}>
            {topic.entries.map((entry) => {
              const { action } = entry;
              if (!action) return null;
              const Icon = ENTRY_ICONS[action.kind];

              return (
                <CommandItem
                  key={entry.id}
                  value={entry.id}
                  keywords={[entry.label, entry.blurb, topic.title, ...(entry.keywords ?? [])]}
                  onSelect={() => run(action)}
                >
                  <Icon className="text-primary" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-sm leading-snug">{entry.label}</span>
                    <span className="truncate text-xs text-muted-foreground">{entry.blurb}</span>
                  </span>
                </CommandItem>
              );
            })}

            <CommandItem
              value={`read-${topic.id}`}
              keywords={['guide', 'docs', 'help', 'explain', topic.title, topic.tagline]}
              onSelect={() => run({ kind: 'topic', topic: topic.id })}
            >
              <BookOpen className="text-muted-foreground" aria-hidden="true" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm leading-snug">Read: {topic.title}</span>
                <span className="truncate text-xs text-muted-foreground">{topic.tagline}</span>
              </span>
            </CommandItem>
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
