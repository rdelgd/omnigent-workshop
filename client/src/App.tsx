import { useMemo, useState } from 'react';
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
  GenieChatMessageList,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToggleGroup,
  ToggleGroupItem,
  useAnalyticsQuery,
  useGenieChat,
} from '@databricks/appkit-ui/react';
import {
  AlertTriangle,
  BatteryWarning,
  CarFront,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';

const SOURCE_TABLE = 'servco_02.parc_watch.vehicle360';
const MARQUES = ['All', 'Toyota', 'Lexus'] as const;
type Marque = (typeof MARQUES)[number];

type Lane = 'recalls' | 'service' | 'battery';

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

export default function App() {
  const [marque, setMarque] = useState<Marque>('All');
  const [lane, setLane] = useState<Lane>('recalls');

  const params = useMemo(() => ({ make: sql.string(marque) }), [marque]);
  const { data, loading, error } = useAnalyticsQuery('parc_summary', params);
  const summary = data?.[0];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4 lg:px-8">
          <span className="flex items-start gap-2">
            <CarFront className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="flex flex-col leading-tight">
              <span className="text-base font-semibold tracking-tight">
                Parc Watch<span className="text-primary">.</span>
              </span>
              <span className="text-xs text-muted-foreground">
                “Parc” = every vehicle you have on the road
              </span>
            </span>
          </span>

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-xs font-medium uppercase tracking-wide text-muted-foreground sm:inline">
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
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-10 px-6 py-10 lg:px-8">
        <section aria-labelledby="headline">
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
                reload the page.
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

            <section aria-label="Contact lists">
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

            <AskTheParc />
          </>
        )}

        <footer className="border-t border-border pt-6 text-xs text-muted-foreground">
          Source: <code className="font-mono">{SOURCE_TABLE}</code> · one row per vehicle · lists
          show the top 200 by urgency · records through {longDate(summary?.data_through)}
        </footer>
      </main>
    </div>
  );
}

const STARTER_QUESTIONS = [
  'Which models have the most vehicles with open recalls?',
  'How many leased vehicles have two or more open recalls?',
  'What is the average battery health by model year?',
  'Which vehicles have never been serviced at all?',
];

function AskTheParc() {
  const { messages, status, error, sendMessage, reset } = useGenieChat({ alias: 'parc' });

  const busy = status === 'streaming' || status === 'loading-history';
  const started = messages.length > 0;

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

        {started && (
          <Button variant="outline" size="sm" onClick={reset} disabled={busy}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Start again
          </Button>
        )}
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {started ? (
            <GenieChatMessageList
              messages={messages}
              status={status}
              className="h-[30rem] px-6 py-5"
            />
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
        cover plug-in and electric vehicles only — those are the ones with a health reading.
        Check the query behind an answer before acting on it.
      </p>
    </section>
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
