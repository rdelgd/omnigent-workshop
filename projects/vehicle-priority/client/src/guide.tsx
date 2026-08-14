/**
 * The app describing itself.
 *
 * `GUIDE` is the single source of truth for what Parc Watch can do. The docs
 * page renders it as prose; the command palette renders the same entries as
 * runnable commands. Adding a capability in one place adds it to both, which is
 * the only way a self-documenting page stays true after a few weeks of changes.
 */
import type { ReactNode } from 'react';
import {
  BookOpen,
  CircleHelp,
  Compass,
  Crosshair,
  Filter,
  Keyboard,
  LifeBuoy,
  Lock,
  ListOrdered,
  Sparkles,
  Table2,
} from 'lucide-react';
import { MOD_KEY, SOURCE_TABLE } from './types';
import type { GuideAction } from './types';

type LucideIcon = typeof Compass;

/** One thing the app can do, runnable from the palette and listed in the docs. */
export type GuideEntry = {
  id: string;
  label: string;
  blurb: string;
  /** Extra words the palette should match on, beyond the label. */
  keywords?: string[];
  action?: GuideAction;
};

export type GuideTopic = {
  id: string;
  title: string;
  icon: LucideIcon;
  /** One line under the heading — also the palette's description for the topic. */
  tagline: string;
  /** The lead paragraphs of the section. */
  summary: ReactNode;
  entries: GuideEntry[];
  /** Reference material that belongs in the docs but not in a command list. */
  notes?: ReactNode;
};

const term = 'font-mono text-[0.8em] text-foreground';

export const GUIDE: GuideTopic[] = [
  {
    id: 'overview',
    title: 'What this is for',
    icon: Compass,
    tagline: 'One screen that answers: which owners do we call first?',
    summary: (
      <>
        <p>
          Parc Watch looks at every vehicle you have on the road and puts the ones that need a
          conversation at the top. It is built for the person who has to pick up the phone this
          morning, not for a monthly review.
        </p>
        <p>
          “Parc” is the motor trade’s word for the whole population of vehicles in service — from
          the French <em>parc automobile</em>. Your parc is every car on your books, whether it was
          sold last week or eight years ago.
        </p>
        <p>
          Nothing here is a report you have to request. The page reads live from your vehicle
          records every time you open it, so the number at the top is today’s number.
        </p>
      </>
    ),
    entries: [
      {
        id: 'goto-parc',
        label: 'Go to the priority lists',
        blurb: 'Back to the main screen',
        keywords: ['home', 'dashboard', 'main', 'back'],
        action: { kind: 'view', view: 'parc' },
      },
      {
        id: 'goto-ask',
        label: 'Ask the analyst a question',
        blurb: 'Jump to the question box at the bottom of the page',
        keywords: ['genie', 'chat', 'analyst', 'question'],
        action: { kind: 'focus', target: 'ask' },
      },
    ],
  },

  {
    id: 'headline',
    title: 'The headline number',
    icon: ListOrdered,
    tagline: 'What counts as “needs attention”, and what does not.',
    summary: (
      <>
        <p>
          The big number is a count of <strong>vehicles</strong>, not of problems. A car with three
          open recalls that is also overdue for service is counted once, because it is one phone
          call.
        </p>
        <p>A vehicle joins that count when any one of these is true:</p>
      </>
    ),
    entries: [
      {
        id: 'marque-all',
        label: 'Show both marques',
        blurb: 'Clear the filter and count the whole parc',
        keywords: ['all', 'clear filter', 'both', 'reset'],
        action: { kind: 'marque', marque: 'All' },
      },
      {
        id: 'marque-toyota',
        label: 'Filter to Toyota',
        blurb: 'Every panel on the page narrows to Toyota',
        keywords: ['toyota', 'filter', 'marque', 'brand'],
        action: { kind: 'marque', marque: 'Toyota' },
      },
      {
        id: 'marque-lexus',
        label: 'Filter to Lexus',
        blurb: 'Every panel on the page narrows to Lexus',
        keywords: ['lexus', 'filter', 'marque', 'brand'],
        action: { kind: 'marque', marque: 'Lexus' },
      },
    ],
    notes: (
      <RuleList
        rules={[
          {
            title: 'An unfixed safety recall',
            body: 'The manufacturer has issued a recall and this vehicle has not been through it yet. This is the one with legal and safety weight behind it.',
          },
          {
            title: 'Overdue for service',
            body: 'Past its service date. Vehicles that have never been serviced at all also land here, and they sort to the very top — those are the owners furthest out of contact.',
          },
          {
            title: 'Battery below 80% health',
            body: 'Only applies to plug-in and fully electric vehicles. 80% is roughly where owners start noticing they are not getting the range they used to.',
          },
        ]}
      />
    ),
  },

  {
    id: 'worklists',
    title: 'The three worklists',
    icon: Table2,
    tagline: 'Ordered so the top of each list is genuinely the most urgent.',
    summary: (
      <>
        <p>
          Under the headline are three lists you can work down. They are not filtered views of one
          list — each one is sorted by what makes a vehicle urgent <em>for that reason</em>, so the
          top row is a real recommendation rather than whatever happened to sort first.
        </p>
        <p>
          Each list shows the top 200 vehicles by urgency. That is a deliberate ceiling: a list
          longer than a day’s calling is a list nobody starts. Use the search box inside a list to
          find a specific model, and the marque buttons in the header to narrow the whole page.
        </p>
      </>
    ),
    entries: [
      {
        id: 'lane-recalls',
        label: 'Open the recalls list',
        blurb: 'Most open recalls first, then longest out of contact',
        keywords: ['recall', 'safety', 'campaign', 'unfixed'],
        action: { kind: 'lane', lane: 'recalls' },
      },
      {
        id: 'lane-service',
        label: 'Open the service list',
        blurb: 'Never-serviced vehicles first, then most overdue',
        keywords: ['service', 'overdue', 'workshop', 'maintenance'],
        action: { kind: 'lane', lane: 'service' },
      },
      {
        id: 'lane-battery',
        label: 'Open the battery list',
        blurb: 'Weakest battery health first',
        keywords: ['battery', 'ev', 'electric', 'range', 'health', 'soh'],
        action: { kind: 'lane', lane: 'battery' },
      },
    ],
    notes: (
      <p className="text-sm leading-relaxed text-muted-foreground">
        The chart under the recalls list groups those vehicles by model. It answers a different
        question from the list — not “who do I call” but “where would one campaign clear the most
        cars at once”.
      </p>
    ),
  },

  {
    id: 'ask',
    title: 'The built-in analyst',
    icon: Sparkles,
    tagline: 'Ask in plain English for anything the three lists don’t cover.',
    summary: (
      <>
        <p>
          The question box at the bottom of the page is for everything the lists were not built to
          answer. Ask it the way you would ask a colleague — “how many leased Lexus have two or more
          open recalls?” — and it works out the query, runs it against the same vehicle records, and
          answers in a sentence with the figures underneath.
        </p>
        <p>
          Every answer comes back as three things: the answer in words, the table of results, and
          the query it ran. That last part is not decoration — it is how you check that it
          understood the question the way you meant it. Open it before you act on a number that
          surprises you.
        </p>
      </>
    ),
    entries: [
      {
        id: 'ask-recall-models',
        label: 'Ask: which models have the most open recalls?',
        blurb: 'Sends the question straight to the analyst',
        keywords: ['recall', 'model', 'worst'],
        action: { kind: 'ask', question: 'Which models have the most vehicles with open recalls?' },
      },
      {
        id: 'ask-leased',
        label: 'Ask: how many leased vehicles have two or more open recalls?',
        blurb: 'Sends the question straight to the analyst',
        keywords: ['lease', 'recall', 'fleet'],
        action: {
          kind: 'ask',
          question: 'How many leased vehicles have two or more open recalls?',
        },
      },
      {
        id: 'ask-battery-year',
        label: 'Ask: what is average battery health by model year?',
        blurb: 'Sends the question straight to the analyst',
        keywords: ['battery', 'year', 'age', 'degradation'],
        action: { kind: 'ask', question: 'What is the average battery health by model year?' },
      },
      {
        id: 'ask-never-serviced',
        label: 'Ask: which vehicles have never been serviced?',
        blurb: 'Sends the question straight to the analyst',
        keywords: ['service', 'never', 'lapsed'],
        action: { kind: 'ask', question: 'Which vehicles have never been serviced at all?' },
      },
    ],
    notes: (
      <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
        <p>
          <strong className="text-foreground">Your chats are kept.</strong> Ask a follow-up and it
          remembers the thread, so “and how many of those are leased?” works. Press{' '}
          <em>Start again</em> for a clean slate — the old conversation is not lost, it moves into{' '}
          <em>Previous chats</em> next to that button, and reopening it carries on where you left
          off.
        </p>
        <p>
          <strong className="text-foreground">It is good at counting and comparing</strong> — totals,
          breakdowns, averages, “which of these is worst”. It is not a forecasting tool and will not
          tell you why something happened.
        </p>
        <p>
          <strong className="text-foreground">Answers come back as prose and a table.</strong> No
          charts, deliberately: a chart drawn automatically from a result set guesses at what you
          meant, and a wrong chart is more convincing than a wrong number.
        </p>
      </div>
    ),
  },

  {
    id: 'glossary',
    title: 'What the numbers mean',
    icon: BookOpen,
    tagline: 'The four fields worth understanding before you quote one.',
    summary: (
      <p>
        Most of the vehicle record explains itself. These four do not, and getting one of them wrong
        is how a plausible number ends up in a meeting.
      </p>
    ),
    entries: [
      {
        id: 'glossary-battery',
        label: 'Why battery figures cover so few vehicles',
        blurb: 'Battery health only exists for plug-in and electric cars',
        keywords: ['battery', 'null', 'hybrid', 'denominator', 'soh'],
        action: { kind: 'topic', topic: 'glossary' },
      },
    ],
    notes: (
      <dl className="divide-y divide-border overflow-hidden rounded-xl border border-border">
        <Definition term="Open recalls">
          The number of recalls on a vehicle that have not been carried out. Add them up to size a
          campaign; count the <em>vehicles</em> to size a calling list. The two numbers are
          different and the page shows both.
        </Definition>
        <Definition term="Battery health">
          The share of its original capacity a battery still holds. It exists{' '}
          <strong>only for plug-in and fully electric vehicles</strong> — about 19,000 of 250,000 on
          your books. It is blank for petrol and diesel cars and, importantly, blank for
          conventional hybrids too. So any “percentage of vehicles with a weak battery” has to be
          measured against those 19,000, never against the whole parc. The page and the analyst both
          do this; it is the single easiest figure to overstate by a factor of ten.
        </Definition>
        <Definition term="State of charge">
          How full an owner typically keeps the battery. This is a <em>habit</em>, not a health
          measure — someone who charges to 60% every night has a perfectly healthy battery. Never
          read it as degradation.
        </Definition>
        <Definition term="How a customer holds the vehicle">
          One of <code className={term}>owned</code>, <code className={term}>leased</code> or{' '}
          <code className={term}>subscription</code>. Useful because a lease ending is a natural
          reason to make contact.
        </Definition>
      </dl>
    ),
  },

  {
    id: 'access',
    title: 'Who sees what',
    icon: Lock,
    tagline: 'Everything runs as you, not as a shared service account.',
    summary: (
      <>
        <p>
          Every list on this page, and every answer from the analyst, runs under{' '}
          <strong>your own name</strong>. If your access covers a subset of the parc — one region,
          one brand, records with the personal details masked — that is what the page shows you, and
          the headline number is recalculated to match.
        </p>
        <p>
          That means two people can open the same screen and correctly see different totals. It also
          means access is granted in one place rather than configured inside the app, so nothing has
          to be kept in step.
        </p>
      </>
    ),
    entries: [],
    notes: (
      <p className="text-sm leading-relaxed text-muted-foreground">
        Source: <code className={term}>{SOURCE_TABLE}</code> — one row per vehicle. The footer of
        the main page shows how current the records are.
      </p>
    ),
  },

  {
    id: 'keyboard',
    title: 'Keyboard shortcuts',
    icon: Keyboard,
    tagline: 'Everything on this page is reachable without the mouse.',
    summary: (
      <p>
        The search box is the fastest route to anything. It lists every function of the app,
        including the ones on this page, and running one takes you straight there.
      </p>
    ),
    entries: [],
    notes: (
      <ul className="space-y-3">
        <Shortcut keys={[MOD_KEY, 'K']} label="Open the search box from anywhere" />
        <Shortcut keys={['?']} label="Open this guide" />
        <Shortcut keys={['↑', '↓']} label="Move through search results" />
        <Shortcut keys={['Enter']} label="Run the highlighted result" />
        <Shortcut keys={['Esc']} label="Close the search box" />
        <Shortcut keys={['Tab']} label="Step through the page — the focused item is always outlined" />
      </ul>
    ),
  },

  {
    id: 'trouble',
    title: 'If something looks off',
    icon: LifeBuoy,
    tagline: 'The three things that actually go wrong, and what to do.',
    summary: (
      <p>
        Nothing on this page can damage your records — it only ever reads them. So the safe first
        move is almost always to reload.
      </p>
    ),
    entries: [],
    notes: (
      <RuleList
        rules={[
          {
            title: 'The page says it can’t reach the vehicle records',
            body: 'Usually the database powering it has gone to sleep between uses and needs a moment to wake up. Wait a few seconds and reload. Nothing is lost.',
          },
          {
            title: 'A list is empty when you expect rows',
            body: 'Check the marque filter in the header first — it applies to every panel at once and is easy to leave set. If it is on “All” and a list is still empty, that is a genuine answer: no vehicles currently meet that rule.',
          },
          {
            title: 'An answer looks wrong',
            body: 'Open the query underneath it. Nine times in ten the question was read differently from how you meant it — usually a date range or which vehicles count — and rephrasing one clause fixes it. Battery questions are the most common: check whether the answer is measured against electric vehicles or the whole parc.',
          },
        ]}
      />
    ),
  },
];

function Definition({ term: label, children }: { term: string; children: ReactNode }) {
  return (
    <div className="bg-card px-5 py-4 sm:px-6 sm:py-5">
      <dt className="text-sm font-semibold tracking-tight">{label}</dt>
      <dd className="mt-1.5 max-w-prose text-sm leading-relaxed text-muted-foreground">
        {children}
      </dd>
    </div>
  );
}

function RuleList({ rules }: { rules: { title: string; body: string }[] }) {
  return (
    <ol className="space-y-4">
      {rules.map((rule, index) => (
        <li key={rule.title} className="flex gap-4">
          <span
            className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold tabular-nums text-primary"
            aria-hidden="true"
          >
            {index + 1}
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight">{rule.title}</p>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground">
              {rule.body}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Shortcut({ keys, label }: { keys: string[]; label: string }) {
  return (
    <li className="flex items-center gap-4">
      <span className="flex shrink-0 gap-1">
        {keys.map((key) => (
          <kbd
            key={key}
            className="min-w-7 rounded-md border border-border bg-muted px-2 py-1 text-center font-sans text-xs font-medium text-foreground shadow-sm"
          >
            {key}
          </kbd>
        ))}
      </span>
      <span className="text-sm leading-relaxed text-muted-foreground">{label}</span>
    </li>
  );
}

/** Icons for the entries that have no topic icon of their own. */
export const ENTRY_ICONS: Record<GuideAction['kind'], LucideIcon> = {
  lane: Table2,
  marque: Filter,
  ask: Sparkles,
  view: Compass,
  topic: CircleHelp,
  focus: Crosshair,
};
