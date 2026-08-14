import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { sql } from '@databricks/appkit-ui/js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  BarChart,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DataTable,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  GenieChatInput,
  GenieChatMessage,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ScrollArea,
  Separator,
  Skeleton,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToggleGroup,
  ToggleGroupItem,
  transformGenieData,
  useAnalyticsQuery,
  useGenieChat,
} from '@databricks/appkit-ui/react';
import type {
  GenieChatStatus,
  GenieMessageItem,
  GenieStatementResponse,
  QueryRegistry,
} from '@databricks/appkit-ui/react';
import {
  AlertTriangle,
  ArrowLeft,
  BatteryWarning,
  BookOpen,
  CarFront,
  History,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { CommandPalette } from './CommandPalette';
import { DocsPage } from './DocsPage';
import { MARQUES, MOD_KEY, SOURCE_TABLE, scrollToId } from './types';
import type { GuideAction, Lane, Marque, PendingQuestion, Route } from './types';

const num = new Intl.NumberFormat('en-US');
const pct = (part: number, whole: number) =>
  whole > 0 ? `${Math.round((part / whole) * 100)}%` : '—';

function longDate(value: string | null | undefined) {
  if (!value) return 'unknown';
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(parsed.valueOf())
    ? value
    : parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** `#docs` / `#docs/glossary` — the hash is the only source of truth for the view. */
function readRoute(): Route {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw.startsWith('docs')) return { view: 'parc', topic: null };
  const topic = raw.slice('docs'.length).replace(/^\//, '');
  return { view: 'docs', topic: topic || null };
}

export default function App() {
  const [marque, setMarque] = useState<Marque>('All');
  const [lane, setLane] = useState<Lane>('recalls');
  const [route, setRoute] = useState<Route>(readRoute);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pending, setPending] = useState<PendingQuestion | null>(null);

  // Bumped by every navigation, including one that lands on the page you are
  // already on, so the scroll effect below fires either way.
  const [navTick, setNavTick] = useState(0);
  const pendingScroll = useRef<string | null>(null);
  const askNonce = useRef(0);

  const params = useMemo(() => ({ make: sql.string(marque) }), [marque]);
  const { data, loading, error } = useAnalyticsQuery('parc_summary', params);
  const summary = data?.[0];

  const navigate = useCallback((next: Route, scrollTo?: string) => {
    pendingScroll.current = scrollTo ?? null;
    const hash = next.view === 'docs' ? `#docs${next.topic ? `/${next.topic}` : ''}` : '';
    window.history.pushState(
      null,
      '',
      `${window.location.pathname}${window.location.search}${hash}`,
    );
    setRoute(next);
    setNavTick((tick) => tick + 1);
  }, []);

  // Back and forward buttons put the hash back; follow it.
  useEffect(() => {
    const sync = () => {
      setRoute(readRoute());
      setNavTick((tick) => tick + 1);
    };
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  useEffect(() => {
    const target =
      pendingScroll.current ?? (route.view === 'docs' && route.topic ? `topic-${route.topic}` : null);
    pendingScroll.current = null;

    if (target) scrollToId(target);
    else window.scrollTo({ top: 0, behavior: 'auto' });
  }, [navTick, route]);

  const runAction = useCallback(
    (action: GuideAction) => {
      switch (action.kind) {
        case 'marque':
          setMarque(action.marque);
          navigate({ view: 'parc', topic: null }, 'headline-panel');
          break;
        case 'lane':
          setLane(action.lane);
          navigate({ view: 'parc', topic: null }, 'worklists');
          break;
        case 'ask':
          askNonce.current += 1;
          setPending({ text: action.question, nonce: askNonce.current });
          navigate({ view: 'parc', topic: null }, 'ask-heading');
          break;
        case 'focus':
          navigate(
            { view: 'parc', topic: null },
            action.target === 'ask'
              ? 'ask-heading'
              : action.target === 'worklists'
                ? 'worklists'
                : 'headline-panel',
          );
          break;
        case 'view':
          navigate({ view: action.view, topic: null });
          break;
        case 'topic':
          navigate({ view: 'docs', topic: action.topic });
          break;
      }
    },
    [navigate],
  );

  // ⌘K from anywhere; ? for the guide, but never while someone is typing.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }

      const target = event.target as HTMLElement | null;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          target.getAttribute('role') === 'combobox');
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === '?') {
        event.preventDefault();
        navigate({ view: 'docs', topic: null });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const onDocs = route.view === 'docs';

  return (
    <div className="min-h-screen bg-background text-foreground">
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} onRun={runAction} />

      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4 lg:px-8">
          <button
            type="button"
            onClick={() => runAction({ kind: 'view', view: 'parc' })}
            className="flex items-start gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CarFront className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="flex flex-col leading-tight">
              <span className="text-base font-semibold tracking-tight">
                Parc Watch<span className="text-primary">.</span>
              </span>
              <span className="text-xs text-muted-foreground">
                “Parc” = every vehicle you have on the road
              </span>
            </span>
          </button>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {!onDocs && (
              <>
                <span className="hidden text-xs font-medium uppercase tracking-wide text-muted-foreground lg:inline">
                  Marque
                </span>
                <ToggleGroup
                  type="single"
                  value={marque}
                  onValueChange={(value) => value && setMarque(value as Marque)}
                  variant="outline"
                  size="sm"
                  aria-label="Filter by marque"
                >
                  {MARQUES.map((option) => (
                    <ToggleGroupItem key={option} value={option} aria-label={`Show ${option}`}>
                      {option}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>

                <Separator orientation="vertical" className="hidden !h-6 sm:block" />
              </>
            )}

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-keyshortcuts={`${MOD_KEY}+K`}
              className={[
                'flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5',
                'text-sm text-muted-foreground transition-colors hover:border-primary/40',
                'hover:text-foreground focus-visible:outline-none focus-visible:ring-2',
                'focus-visible:ring-ring motion-reduce:transition-none sm:px-3',
              ].join(' ')}
            >
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Search</span>
              <span className="hidden shrink-0 gap-0.5 sm:flex" aria-hidden="true">
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[0.7rem] font-medium">
                  {MOD_KEY}
                </kbd>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[0.7rem] font-medium">
                  K
                </kbd>
              </span>
              <span className="sr-only sm:hidden">Search everything this app can do</span>
            </button>

            <Button
              variant={onDocs ? 'default' : 'ghost'}
              size="sm"
              onClick={() =>
                runAction(onDocs ? { kind: 'view', view: 'parc' } : { kind: 'view', view: 'docs' })
              }
            >
              {onDocs ? (
                <>
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Back to the parc
                </>
              ) : (
                <>
                  <BookOpen className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Guide</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      {onDocs ? (
        <DocsPage onRun={runAction} onOpenPalette={() => setPaletteOpen(true)} />
      ) : (
        <ParcPage
          marque={marque}
          lane={lane}
          setLane={setLane}
          params={params}
          summary={summary}
          loading={loading}
          error={error}
          pending={pending}
          onOpenGuide={(topic) => navigate({ view: 'docs', topic: topic ?? null })}
        />
      )}
    </div>
  );
}

type Summary = QueryRegistry['parc_summary']['result'][number];

function ParcPage({
  marque,
  lane,
  setLane,
  params,
  summary,
  loading,
  error,
  pending,
  onOpenGuide,
}: {
  marque: Marque;
  lane: Lane;
  setLane: (lane: Lane) => void;
  params: { make: ReturnType<typeof sql.string> };
  summary: Summary | undefined;
  loading: boolean;
  error: string | null;
  pending: PendingQuestion | null;
  onOpenGuide: (topic?: string) => void;
}) {
  return (
    <main className="mx-auto max-w-7xl space-y-10 px-6 py-10 lg:px-8">
        <section aria-labelledby="headline" id="headline-panel" className="scroll-mt-28">
          <h1 id="headline" className="sr-only">
            Vehicles needing attention
          </h1>

          {loading && <HeadlineSkeleton />}

          {!loading && error && (
            <Alert variant="destructive">
              <AlertTriangle className="size-4" aria-hidden="true" />
              <AlertTitle>We couldn’t reach the vehicle records</AlertTitle>
              <AlertDescription>
                Nothing is lost — this is usually a warehouse waking up. Give it a moment and
                reload the page.{' '}
                <button
                  type="button"
                  onClick={() => onOpenGuide('trouble')}
                  className="underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  What else could this be?
                </button>
              </AlertDescription>
            </Alert>
          )}

          {!loading && !error && summary && summary.vehicles === 0 && (
            <Empty className="rounded-xl border border-dashed border-border py-16">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CarFront className="size-6" aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>No {marque} vehicles in the parc</EmptyTitle>
                <EmptyDescription>
                  Switch the marque filter back to All to see the full book of vehicles.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}

          {!loading && !error && summary && summary.vehicles > 0 && (
            <Headline
              needsAttention={summary.needs_attention}
              vehicles={summary.vehicles}
              dataThrough={summary.data_through}
              marque={marque}
            />
          )}
        </section>

        {!loading && !error && summary && summary.vehicles > 0 && (
          <>
            <section aria-label="Priority lists" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <LaneCard
                  lane="recalls"
                  active={lane === 'recalls'}
                  onSelect={setLane}
                  icon={ShieldAlert}
                  label="Open safety recalls"
                  value={summary.recall_vehicles}
                  tone="critical"
                  context={`${pct(summary.recall_vehicles, summary.vehicles)} of the parc · ${num.format(
                    summary.open_recalls,
                  )} recalls outstanding`}
                />
                <LaneCard
                  lane="service"
                  active={lane === 'service'}
                  onSelect={setLane}
                  icon={Wrench}
                  label="Service overdue"
                  value={summary.service_due_vehicles}
                  tone="warning"
                  context={`${pct(
                    summary.service_due_vehicles,
                    summary.vehicles,
                  )} of the parc · ${num.format(
                    summary.never_serviced_vehicles,
                  )} never serviced at all`}
                />
                <LaneCard
                  lane="battery"
                  active={lane === 'battery'}
                  onSelect={setLane}
                  icon={BatteryWarning}
                  label="Battery health at risk"
                  value={summary.battery_risk_vehicles}
                  tone="primary"
                  context={`Below 80% capacity · out of ${num.format(
                    summary.electrified_vehicles,
                  )} electrified vehicles`}
                />
              </div>
            </section>

            <section aria-label="Contact lists" id="worklists" className="scroll-mt-28">
              <Tabs value={lane} onValueChange={(value) => setLane(value as Lane)}>
                <TabsList>
                  <TabsTrigger value="recalls">Recalls</TabsTrigger>
                  <TabsTrigger value="service">Service</TabsTrigger>
                  <TabsTrigger value="battery">Battery</TabsTrigger>
                </TabsList>

                <TabsContent value="recalls" className="mt-6 space-y-6">
                  <Worklist
                    title="Call these owners first"
                    read={`${num.format(
                      summary.recall_vehicles,
                    )} vehicles are carrying at least one unfixed safety recall. The list starts with the cars carrying the most, and among those, the ones nobody has seen for longest.`}
                    queryKey="recall_worklist"
                    params={params}
                  />
                  <Card className="block">
                    <CardHeader>
                      <CardTitle className="text-lg">Where the recalls sit</CardTitle>
                      <CardDescription className="max-w-prose leading-relaxed">
                        Vehicles with an open recall, by model. The top few models are where a
                        single campaign clears the most cars.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <BarChart
                        queryKey="recalls_by_model"
                        parameters={params}
                        xKey="model"
                        yKey="vehicles"
                        orientation="horizontal"
                        height={420}
                        colorPalette="categorical"
                        ariaLabel="Number of vehicles with at least one open recall, by model"
                      />
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="service" className="mt-6">
                  <Worklist
                    title="Overdue for a workshop visit"
                    read={`${num.format(
                      summary.service_due_vehicles,
                    )} vehicles are past due. Cars that have never been serviced sit at the top — they are the owners furthest out of contact.`}
                    queryKey="service_worklist"
                    params={params}
                  />
                </TabsContent>

                <TabsContent value="battery" className="mt-6">
                  <Worklist
                    title="Batteries losing capacity"
                    read={`${num.format(
                      summary.battery_risk_vehicles,
                    )} electric and plug-in vehicles are below 80% of original battery capacity — the point owners start noticing lost range. Weakest first.`}
                    queryKey="battery_worklist"
                    params={params}
                  />
                </TabsContent>
              </Tabs>
            </section>

            <AskTheParc pending={pending} onOpenGuide={onOpenGuide} />
          </>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-border pt-6 text-xs text-muted-foreground">
          <span>
            Source: <code className="font-mono">{SOURCE_TABLE}</code> · one row per vehicle · lists
            show the top 200 by urgency · records through {longDate(summary?.data_through)}
          </span>
          <button
            type="button"
            onClick={() => onOpenGuide()}
            className="flex items-center gap-1.5 rounded-md font-medium text-foreground underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BookOpen className="size-3.5" aria-hidden="true" />
            How to read this page
          </button>
        </footer>
      </main>
  );
}

const STARTER_QUESTIONS = [
  'Which models have the most vehicles with open recalls?',
  'How many leased vehicles have two or more open recalls?',
  'What is the average battery health by model year?',
  'Which vehicles have never been serviced at all?',
];

/**
 * Genie keeps the messages; the browser only keeps the pointers.
 *
 * `useGenieChat` reads `?conversationId=` exactly once, on mount, and there is
 * no exposed way to load a different conversation into a live hook. So the list
 * below stores conversation ids, and reopening one means setting that param and
 * remounting the chat — see `AskTheParc`.
 */
const CONVERSATION_PARAM = 'conversationId';
const PAST_CHATS_KEY = 'parc-watch:past-chats:v1';
const MAX_PAST_CHATS = 12;

type PastChat = { id: string; title: string; questions: number; at: number };

function readPastChats(): PastChat[] {
  try {
    const raw = window.localStorage.getItem(PAST_CHATS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.flatMap((entry) => {
      if (typeof entry !== 'object' || entry === null) return [];
      const { id, title, at, questions } = entry as Partial<PastChat>;
      if (typeof id !== 'string' || typeof title !== 'string' || typeof at !== 'number') return [];
      return [{ id, title, at, questions: typeof questions === 'number' ? questions : 1 }];
    });
  } catch {
    // Unparseable or unavailable storage: start with an empty list rather than
    // taking the whole question box down with it.
    return [];
  }
}

function setConversationParam(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set(CONVERSATION_PARAM, id);
  else url.searchParams.delete(CONVERSATION_PARAM);
  window.history.replaceState({}, '', url.toString());
}

function timeAgo(at: number): string {
  const minutes = Math.round((Date.now() - at) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days}d ago`;
}

function AskTheParc({
  pending,
  onOpenGuide,
}: {
  pending: PendingQuestion | null;
  onOpenGuide: (topic?: string) => void;
}) {
  const [pastChats, setPastChats] = useState<PastChat[]>(readPastChats);
  // Remounting the chat is what reopens a conversation, so every switch bumps this.
  const [instance, setInstance] = useState(0);
  const [resumed, setResumed] = useState(
    () => new URLSearchParams(window.location.search).has(CONVERSATION_PARAM),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(PAST_CHATS_KEY, JSON.stringify(pastChats));
    } catch {
      // Private browsing or a full quota. The list is a convenience — losing it
      // must not break asking questions.
    }
  }, [pastChats]);

  const remember = useCallback((id: string, title: string, questions: number) => {
    const at = Date.now();
    setPastChats((prev) => [
      { id, title, questions, at },
      ...prev.filter((chat) => chat.id !== id).slice(0, MAX_PAST_CHATS - 1),
    ]);
  }, []);

  const openPastChat = useCallback((id: string) => {
    setConversationParam(id);
    setResumed(true);
    setInstance((n) => n + 1);
  }, []);

  const startFresh = useCallback(() => {
    setConversationParam(null);
    setResumed(false);
    setInstance((n) => n + 1);
  }, []);

  const forget = useCallback((id: string) => {
    setPastChats((prev) => prev.filter((chat) => chat.id !== id));
  }, []);

  const forgetAll = useCallback(() => setPastChats([]), []);

  return (
    <ParcChat
      key={instance}
      resumed={resumed}
      pastChats={pastChats}
      pending={pending}
      onOpenGuide={onOpenGuide}
      onRemember={remember}
      onOpenPastChat={openPastChat}
      onStartFresh={startFresh}
      onForget={forget}
      onForgetAll={forgetAll}
    />
  );
}

function ParcChat({
  resumed,
  pastChats,
  pending,
  onOpenGuide,
  onRemember,
  onOpenPastChat,
  onStartFresh,
  onForget,
  onForgetAll,
}: {
  resumed: boolean;
  pastChats: PastChat[];
  pending: PendingQuestion | null;
  onOpenGuide: (topic?: string) => void;
  onRemember: (id: string, title: string, questions: number) => void;
  onOpenPastChat: (id: string) => void;
  onStartFresh: () => void;
  onForget: (id: string) => void;
  onForgetAll: () => void;
}) {
  const { messages, status, error, conversationId, sendMessage } = useGenieChat({ alias: 'parc' });

  const loadingHistory = status === 'loading-history';
  const busy = status === 'streaming' || loadingHistory;
  // Treat a reopening conversation as started so the starter chips don't flash
  // up in the gap before its messages arrive.
  const started = messages.length > 0 || loadingHistory;

  const firstQuestion = messages.find((message) => message.role === 'user')?.content;
  const questionCount = messages.filter((message) => message.role === 'user').length;

  // Remember the conversation as soon as it has an id and a question to name it
  // by, and again as it grows, so the list stays ordered by recent activity.
  useEffect(() => {
    if (!conversationId || !firstQuestion) return;
    onRemember(conversationId, firstQuestion, questionCount);
  }, [conversationId, firstQuestion, questionCount, onRemember]);

  // A question fired from the search box arrives as a prop. The nonce is what
  // makes asking the same one twice work; the ref stops a re-render re-sending it.
  const askedNonce = useRef(0);
  useEffect(() => {
    if (!pending || pending.nonce === askedNonce.current) return;
    askedNonce.current = pending.nonce;
    sendMessage(pending.text);
  }, [pending, sendMessage]);

  return (
    <section aria-labelledby="ask-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id="ask-heading"
            className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight"
          >
            <Sparkles className="size-5 text-primary" aria-hidden="true" />
            Ask about the parc
          </h2>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
            For the questions the lists above don’t answer. Ask in plain English and you’ll get a
            number or a table back, with the working shown.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {pastChats.length > 0 && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="sm">
                  <History className="size-4" aria-hidden="true" />
                  Previous chats
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs tabular-nums">
                    {pastChats.length}
                  </span>
                </Button>
              </PopoverTrigger>

              <PopoverContent align="end" className="w-[22rem] p-0">
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <p className="text-sm font-medium">Previous chats</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onForgetAll}
                    className="text-muted-foreground"
                  >
                    Clear all
                  </Button>
                </div>
                <Separator />

                <ul className="max-h-[19rem] overflow-y-auto p-2">
                  {pastChats.map((chat) => (
                    <li key={chat.id} className="flex items-start gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenPastChat(chat.id)}
                        className={[
                          'min-w-0 flex-1 rounded-md px-2 py-2 text-left transition-colors',
                          'hover:bg-muted focus-visible:outline-none focus-visible:ring-2',
                          'focus-visible:ring-ring motion-reduce:transition-none',
                          chat.id === conversationId ? 'bg-muted' : '',
                        ].join(' ')}
                      >
                        <span className="line-clamp-2 text-sm leading-snug">{chat.title}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {timeAgo(chat.at)}
                          {chat.questions > 1 ? ` · ${chat.questions} questions` : ''}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onForget(chat.id)}
                        aria-label={`Forget “${chat.title}”`}
                        className={[
                          'mt-2 rounded-md p-1.5 text-muted-foreground transition-colors',
                          'hover:bg-muted hover:text-foreground focus-visible:outline-none',
                          'focus-visible:ring-2 focus-visible:ring-ring',
                          'motion-reduce:transition-none',
                        ].join(' ')}
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </PopoverContent>
            </Popover>
          )}

          {started && (
            <Button variant="outline" size="sm" onClick={onStartFresh} disabled={busy}>
              <RotateCcw className="size-4" aria-hidden="true" />
              Start again
            </Button>
          )}
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {resumed && started && (
            <p className="flex items-center gap-2 border-b border-border bg-muted/40 px-6 py-2.5 text-xs text-muted-foreground">
              <History className="size-3.5 shrink-0" aria-hidden="true" />
              Reopened from your previous chats — ask another question to carry it on.
            </p>
          )}

          {loadingHistory && messages.length === 0 ? (
            <div className="h-[30rem] space-y-4 px-6 py-5">
              <p className="text-sm text-muted-foreground">Reopening your chat…</p>
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : started ? (
            <AnswerList messages={messages} status={status} className="h-[30rem] px-6 py-5" />
          ) : (
            <div className="px-6 py-10 sm:px-10 sm:py-12">
              <p className="text-base font-medium">Not sure where to start?</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Tap one of these, or type your own question below.
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {STARTER_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => sendMessage(question)}
                    disabled={busy}
                    className={[
                      'rounded-full border border-border bg-background px-4 py-2 text-sm',
                      'leading-snug text-left transition-colors hover:border-primary/50',
                      'hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2',
                      'focus-visible:ring-ring focus-visible:ring-offset-2',
                      'focus-visible:ring-offset-background disabled:opacity-50',
                      'motion-reduce:transition-none',
                    ].join(' ')}
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="px-6 pb-5">
              <Alert variant="destructive">
                <AlertTriangle className="size-4" aria-hidden="true" />
                <AlertTitle>That question didn’t come back</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            </div>
          )}

          <div className="border-t border-border bg-muted/30 px-4 py-3">
            <GenieChatInput
              onSend={sendMessage}
              disabled={busy}
              placeholder="e.g. how many Lexus need contacting in the next month?"
            />
          </div>
        </CardContent>
      </Card>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Answers are generated from the same vehicle records as the lists above. Battery figures
        cover plug-in and electric vehicles only — those are the ones with a health reading. Check
        the query behind an answer before acting on it, and see{' '}
        <button
          type="button"
          onClick={() => onOpenGuide('glossary')}
          className="font-medium text-foreground underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          what the numbers mean
        </button>{' '}
        if one surprises you.
      </p>
    </section>
  );
}

/**
 * Answers are prose + SQL + a table, and nothing else.
 *
 * AppKit's `GenieChatMessageList` renders `GenieQueryVisualization` for any
 * result it can infer a chart from, and defaults to the Chart tab — there is no
 * prop to turn that off. Genie itself never returns a chart; the inference is
 * entirely client-side. So this renders the list instead, reusing AppKit's
 * message bubble (markdown answer + collapsible SQL) with `queryResults`
 * emptied so no chart can be built, then draws the table itself.
 */
const EMPTY_QUERY_RESULTS = new Map<string, GenieStatementResponse>();
const ANSWER_ROW_LIMIT = 50;

/**
 * AppKit declares `TERMINAL_STATUSES` in its types but never re-exports the
 * value from the bundled entrypoint, so importing it typechecks and then fails
 * the build. Two strings, copied from `dist/react/genie/types.js`.
 */
const TERMINAL_STATUSES = new Set(['COMPLETED', 'FAILED']);

function AnswerList({
  messages,
  status,
  className,
}: {
  messages: GenieMessageItem[];
  status: GenieChatStatus;
  className?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const viewport = scrollRef.current?.querySelector('[data-slot="scroll-area-viewport"]');
    if (viewport) viewport.scrollTop = viewport.scrollHeight;
  }, [messages.length, status]);

  // Same filter AppKit applies: hide assistant placeholders that have no content
  // and haven't reached a terminal status yet.
  const visible = messages.filter(
    (message) =>
      message.role !== 'assistant' ||
      message.content ||
      (message.id !== '' && TERMINAL_STATUSES.has(message.status)),
  );

  const last = messages[messages.length - 1];
  const working =
    status === 'streaming' &&
    last?.role === 'assistant' &&
    !last.content &&
    !TERMINAL_STATUSES.has(last.status);

  return (
    <ScrollArea
      ref={scrollRef}
      className={['[&_[data-slot=scroll-area-viewport]>div]:!block', className ?? ''].join(' ')}
    >
      <div className="flex min-w-0 flex-col gap-4">
        {visible.map((message) => (
          <div key={message.id} className="flex flex-col gap-2">
            <GenieChatMessage message={{ ...message, queryResults: EMPTY_QUERY_RESULTS }} />
            {[...message.queryResults.entries()].map(([id, result]) => (
              <ResultTable key={id} result={result} />
            ))}
          </div>
        ))}

        {working && (
          <p className="flex items-center gap-2 px-11 text-sm text-muted-foreground">
            <Spinner className="size-3" />
            Working on it…
          </p>
        )}
      </div>
    </ScrollArea>
  );
}

function ResultTable({ result }: { result: GenieStatementResponse }) {
  const data = useMemo(() => transformGenieData(result), [result]);
  if (!data || data.rows.length === 0) return null;

  const truncated = data.rows.length > ANSWER_ROW_LIMIT;
  const rows = truncated ? data.rows.slice(0, ANSWER_ROW_LIMIT) : data.rows;
  const alignRight = (column: (typeof data.columns)[number]) =>
    column.category === 'numeric' ? 'text-right tabular-nums' : '';

  return (
    <Card className="ml-11 overflow-hidden p-0">
      <div className="max-h-[19rem] overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {data.columns.map((column) => (
                <TableHead key={column.name} className={alignRight(column)}>
                  {column.name}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={index}>
                {data.columns.map((column) => (
                  <TableCell key={column.name} className={alignRight(column)}>
                    {row[column.name] != null ? String(row[column.name]) : '—'}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {truncated && (
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          Showing the first {ANSWER_ROW_LIMIT} of {num.format(data.rows.length)} rows.
        </p>
      )}
    </Card>
  );
}

function Headline({
  needsAttention,
  vehicles,
  dataThrough,
  marque,
}: {
  needsAttention: number;
  vehicles: number;
  dataThrough: string;
  marque: Marque;
}) {
  return (
    <div className="deep-panel overflow-hidden rounded-2xl px-8 py-10 sm:px-12 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] deep-muted">
        {marque === 'All' ? 'Toyota & Lexus parc' : `${marque} parc`} · records through{' '}
        {longDate(dataThrough)}
      </p>

      <p
        key={needsAttention}
        className="rise-in mt-6 text-6xl font-semibold tabular-nums tracking-tight sm:text-7xl lg:text-8xl"
      >
        {num.format(needsAttention)}
      </p>

      <p className="mt-4 max-w-2xl text-lg leading-relaxed sm:text-xl">
        vehicles need someone to reach out — {pct(needsAttention, vehicles)} of the{' '}
        {num.format(vehicles)} on your books.
      </p>

      <p className="mt-6 max-w-2xl border-t deep-divider pt-6 text-sm leading-relaxed deep-muted">
        A vehicle lands here when it has an unfixed safety recall, it is overdue for service, or
        its battery has dropped below 80% health. Pick a list below and work down it.
      </p>
    </div>
  );
}

function HeadlineSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading the vehicle parc</span>
      <div className="deep-panel rounded-2xl px-8 py-10 sm:px-12 sm:py-14">
        <Skeleton className="h-3 w-56 opacity-40" />
        <Skeleton className="mt-6 h-20 w-72 opacity-40" />
        <Skeleton className="mt-5 h-5 w-full max-w-md opacity-40" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="mt-3 h-10 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-4 w-40" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

const TONE_STYLES = {
  critical: { text: 'text-destructive', bar: 'bg-destructive' },
  warning: { text: 'text-warning', bar: 'bg-warning' },
  primary: { text: 'text-primary', bar: 'bg-primary' },
} as const;

function LaneCard({
  lane,
  active,
  onSelect,
  icon: Icon,
  label,
  value,
  context,
  tone,
}: {
  lane: Lane;
  active: boolean;
  onSelect: (lane: Lane) => void;
  icon: typeof ShieldAlert;
  label: string;
  value: number;
  context: string;
  tone: keyof typeof TONE_STYLES;
}) {
  const styles = TONE_STYLES[tone];

  return (
    <button
      type="button"
      onClick={() => onSelect(lane)}
      aria-pressed={active}
      className={[
        'group relative overflow-hidden rounded-xl border bg-card p-6 text-left transition-all',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        'focus-visible:ring-offset-background hover:-translate-y-0.5 hover:shadow-md',
        'motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        active ? 'border-foreground/25 shadow-sm' : 'border-border',
      ].join(' ')}
    >
      <span
        className={[
          'absolute inset-x-0 top-0 h-1 transition-opacity',
          styles.bar,
          active ? 'opacity-100' : 'opacity-0 group-hover:opacity-60',
        ].join(' ')}
        aria-hidden="true"
      />

      <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <Icon className={`size-4 ${styles.text}`} aria-hidden="true" />
        {label}
      </span>

      <span className="mt-3 block text-4xl font-semibold tabular-nums tracking-tight">
        {num.format(value)}
      </span>

      <span className="mt-2 block text-sm leading-relaxed text-muted-foreground">{context}</span>
    </button>
  );
}

function Worklist({
  title,
  read,
  queryKey,
  params,
}: {
  title: string;
  read: string;
  queryKey: 'recall_worklist' | 'service_worklist' | 'battery_worklist';
  params: { make: ReturnType<typeof sql.string> };
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription className="max-w-prose leading-relaxed">{read}</CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          queryKey={queryKey}
          parameters={params}
          filterColumn="vehicle"
          filterPlaceholder="Find a model…"
          pageSize={10}
          ariaLabel={title}
        />
      </CardContent>
    </Card>
  );
}
