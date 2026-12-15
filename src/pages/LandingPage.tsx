import {
  Activity,
  ArrowRight,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  LayoutDashboard,
  Lock,
  Share2,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { MarketingLayout } from '../layouts/MarketingLayout';

interface PreviewOption {
  id: string;
  label: string;
  votes: number;
}

const INITIAL_PREVIEW_OPTIONS: PreviewOption[] = [
  { id: 'opt-1', label: 'Real-time analytics dashboard', votes: 134 },
  { id: 'opt-2', label: 'Instant link & QR audience sharing', votes: 78 },
  { id: 'opt-3', label: 'Duplicate-vote ballot protection', votes: 36 },
];

const VELOCITY_SERIES = [18, 29, 24, 42, 37, 54, 49, 68, 62, 84];

type ShowcaseTab = 'management' | 'results' | 'voting' | 'analytics';

const SHOWCASE_TABS: Array<{
  id: ShowcaseTab;
  label: string;
  title: string;
  description: string;
}> = [
  {
    id: 'management',
    label: 'Poll Management',
    title: 'Control every active and closed poll from one workspace.',
    description:
      'Search by question or link slug, filter by live status, copy public voting URLs in one click, edit answer options without losing counts, or lock voting whenever a session wraps up.',
  },
  {
    id: 'results',
    label: 'Live Results',
    title: 'Stream vote tallies across every screen without page refreshes.',
    description:
      'As soon as a participant submits a choice, Quorum broadcasts updated vote totals and option percentages over poll-scoped WebSocket channels backed by Redis counters.',
  },
  {
    id: 'voting',
    label: 'Audience Voting',
    title: 'Frictionless guest voting with server-enforced integrity.',
    description:
      'Participants open your public link from desktop or mobile and vote immediately without creating an account, while unique participant constraints block repeat submissions.',
  },
  {
    id: 'analytics',
    label: 'Dashboard Analytics',
    title: 'Track overall engagement across your live sessions.',
    description:
      'Monitor active polls, closed archives, and cumulative audience votes in real time from a crisp analytics overview tailored for fast decisions.',
  },
];

const FEATURES = [
  {
    title: 'Instant Poll Creation',
    description:
      'Compose a clear question with 2 to 10 choices and publish a ready-to-share voting link in seconds.',
    icon: Zap,
  },
  {
    title: 'Real-Time Results',
    description:
      'Watch percentages and bar distributions update live via WebSockets as every participant votes.',
    icon: BarChart3,
  },
  {
    title: 'Secure Voting',
    description:
      'Server-side validation, unique database indexes, and session fingerprinting guard against ballot stuffing.',
    icon: ShieldCheck,
  },
  {
    title: 'Easy Poll Sharing',
    description:
      'Every poll generates a clean public URL you can copy straight into chat, slides, or meeting notes.',
    icon: Share2,
  },
  {
    title: 'Interactive Dashboard',
    description:
      'Search polls, switch status filters, close or reopen sessions, and manage options from one clean table.',
    icon: LayoutDashboard,
  },
  {
    title: 'Live Audience Engagement',
    description:
      'Guests vote from any device without registration friction, keeping meetings, lectures, and town halls moving.',
    icon: Users,
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create a Poll',
    description:
      'Write your question, add your answer options, and publish immediately from the Quorum dashboard.',
  },
  {
    step: '02',
    title: 'Share Your Link',
    description:
      'Copy your public voting URL and drop it into a live meeting, classroom slide, or team channel.',
  },
  {
    step: '03',
    title: 'Watch Results Live',
    description:
      'Follow incoming votes and live option percentages in real time without refreshing your browser.',
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [previewOptions, setPreviewOptions] = useState<PreviewOption[]>(INITIAL_PREVIEW_OPTIONS);
  const [votedOptionId, setVotedOptionId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('management');

  const totalPreviewVotes = previewOptions.reduce((sum, opt) => sum + opt.votes, 0);
  const maxPreviewVotes = previewOptions.reduce((max, opt) => Math.max(max, opt.votes), 0);

  const handleSampleVote = (optionId: string) => {
    setPreviewOptions((prev) =>
      prev.map((opt) => {
        if (votedOptionId === optionId) return opt;
        if (opt.id === optionId) {
          return { ...opt, votes: opt.votes + 1 };
        }
        if (votedOptionId && opt.id === votedOptionId) {
          return { ...opt, votes: Math.max(0, opt.votes - 1) };
        }
        return opt;
      })
    );
    setVotedOptionId(optionId);
  };

  const handleResetSample = () => {
    setPreviewOptions(INITIAL_PREVIEW_OPTIONS);
    setVotedOptionId(null);
  };

  const currentShowcase = SHOWCASE_TABS.find((t) => t.id === activeTab) ?? SHOWCASE_TABS[0];

  return (
    <MarketingLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-50/60 via-white to-transparent"
        />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-22">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wide text-indigo-700">
              Real-Time Polling Platform
            </p>
            <h1
              className="mt-3 font-display font-bold tracking-tight text-slate-900 text-balance"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', lineHeight: 1.07 }}
            >
              Every Vote Matters. Every Result Happens Live.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Create interactive polls, share them instantly, and watch responses come alive in
              real time. Make decisions together with Quorum.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={user ? '/polls/new' : '/signup'}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Create Your First Poll</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Explore How It Works
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                No signup required to vote
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Instant WebSocket results
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Duplicate-vote defense
              </span>
            </div>
          </div>

          {/* Interactive Product Dashboard Preview */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              {/* Preview Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono text-slate-700">/vote/q3-priorities</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900">
                    {totalPreviewVotes} votes
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                  <span>Live stream</span>
                </div>
              </div>

              {/* Preview Body */}
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="font-display text-base sm:text-lg font-semibold tracking-tight text-slate-900 text-balance">
                    Which workflow improvement should we ship first in Q3?
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Click any option below to test the live distribution preview.
                </p>

                <div className="mt-5 space-y-3.5">
                  {previewOptions.map((opt) => {
                    const percentage =
                      totalPreviewVotes > 0 ? (opt.votes / totalPreviewVotes) * 100 : 0;
                    const isLeader = maxPreviewVotes > 0 && opt.votes === maxPreviewVotes;
                    const isSelected = votedOptionId === opt.id;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSampleVote(opt.id)}
                        className={`w-full rounded-lg border p-3 text-left transition-colors ${
                          isSelected
                            ? 'border-indigo-300 bg-indigo-50/40'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-sm font-medium text-slate-900">
                            {opt.label}
                            {isSelected && (
                              <span className="ml-2 text-xs font-medium text-indigo-700">
                                · Selected
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-xs tabular-nums text-slate-600 shrink-0">
                            {opt.votes} ·{' '}
                            <strong className="font-semibold text-slate-900">
                              {percentage.toFixed(1)}%
                            </strong>
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ease-out ${
                              isLeader ? 'bg-indigo-700' : 'bg-slate-300'
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Compact Real-Time Activity Visualization */}
                <div className="mt-5 flex items-end justify-between gap-4 border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs font-medium text-slate-700">Response Velocity</p>
                    <p className="text-xs text-slate-500">
                      {votedOptionId ? (
                        <button
                          type="button"
                          onClick={handleResetSample}
                          className="font-medium text-indigo-700 hover:underline"
                        >
                          Reset sample vote
                        </button>
                      ) : (
                        'Interactive sample preview'
                      )}
                    </p>
                  </div>
                  <div
                    className="flex h-9 items-end gap-1"
                    aria-label="Live vote activity chart"
                  >
                    {VELOCITY_SERIES.map((val, idx) => {
                      const heightPct = votedOptionId && idx === VELOCITY_SERIES.length - 1 ? 96 : val;
                      return (
                        <span
                          key={idx}
                          className={`w-2 rounded-t-xs transition-all duration-300 ${
                            idx >= VELOCITY_SERIES.length - 2 ? 'bg-indigo-700' : 'bg-slate-200'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-indigo-700">Features</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Built for speed, accuracy, and calm live facilitation.
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Every detail works together so hosts run smooth sessions and audiences vote without
            friction.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50/70 text-indigo-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-indigo-700">How It Works</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              From draft question to live consensus in three steps.
            </h2>
          </div>

          <div className="relative mt-12 grid gap-8 lg:grid-cols-3">
            {/* Desktop Step Connector */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-10 right-10 top-6 hidden h-px bg-slate-200 lg:block"
            />

            {STEPS.map((item) => (
              <div key={item.step} className="relative flex flex-col">
                <div className="relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-indigo-200 bg-white font-mono text-sm font-semibold tabular-nums text-indigo-700">
                  {item.step}
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Product Showcase & About Section */}
      <section id="about" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wide text-indigo-700">Product Showcase</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              One cohesive workflow for hosts and participants.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Quorum pairs an authenticated React workspace with a Go REST API, MongoDB unique
              constraints, and Redis Pub/Sub broadcasting so every view stays synchronized.
            </p>

            <div
              role="tablist"
              aria-label="Product workflow views"
              className="mt-7 flex flex-col gap-2"
            >
              {SHOWCASE_TABS.map((tab) => {
                const selected = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg border px-4 py-3 text-left transition-colors ${
                      selected
                        ? 'border-indigo-200 bg-white text-slate-900 shadow-xs'
                        : 'border-transparent bg-transparent text-slate-600 hover:border-slate-200 hover:bg-white/70 hover:text-slate-900'
                    }`}
                  >
                    <p
                      className={`font-display text-sm font-semibold ${
                        selected ? 'text-indigo-700' : 'text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">{tab.title}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
                <span className="font-display text-sm font-semibold text-slate-900">
                  {currentShowcase.label}
                </span>
                <span className="font-mono text-xs text-slate-500">quorum.app</span>
              </div>

              <div className="p-6">
                <p className="text-sm leading-relaxed text-slate-600">
                  {currentShowcase.description}
                </p>

                {activeTab === 'management' && (
                  <div className="mt-6 overflow-hidden rounded-lg border border-slate-200">
                    <div className="divide-y divide-slate-100 text-sm">
                      {[
                        {
                          q: 'Architecture sync: API gateway option?',
                          slug: '/vote/api-gateway-q3',
                          votes: 142,
                          status: 'Active',
                        },
                        {
                          q: 'Team offsite preferred week?',
                          slug: '/vote/team-offsite-oct',
                          votes: 64,
                          status: 'Active',
                        },
                        {
                          q: 'Design system typography pairing',
                          slug: '/vote/ds-typography',
                          votes: 98,
                          status: 'Closed',
                        },
                      ].map((row) => (
                        <div
                          key={row.slug}
                          className="flex items-center justify-between gap-4 px-4 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">{row.q}</p>
                            <p className="truncate font-mono text-xs text-slate-500">{row.slug}</p>
                          </div>
                          <div className="flex items-center gap-4 shrink-0 text-xs">
                            <span
                              className={
                                row.status === 'Active'
                                  ? 'font-medium text-emerald-700'
                                  : 'font-medium text-slate-500'
                              }
                            >
                              {row.status}
                            </span>
                            <span className="w-16 text-right font-mono tabular-nums text-slate-700">
                              {row.votes} votes
                            </span>
                            <span className="inline-flex items-center gap-1 text-slate-400">
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'results' && (
                  <div className="mt-6 space-y-4 rounded-lg border border-slate-200 p-5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                        <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                        Live updates connected
                      </span>
                      <span className="font-mono tabular-nums text-slate-700">312 total votes</span>
                    </div>
                    {[
                      { label: 'Option A · Automated canary rollouts', pct: 58.3, count: 182 },
                      { label: 'Option B · Scheduled weekly releases', pct: 27.6, count: 86 },
                      { label: 'Option C · Manual feature flags', pct: 14.1, count: 44 },
                    ].map((bar, idx) => (
                      <div key={bar.label} className="space-y-1.5">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="font-medium text-slate-900">{bar.label}</span>
                          <span className="font-mono tabular-nums text-slate-600">
                            {bar.count} · {bar.pct}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              idx === 0 ? 'bg-indigo-700' : 'bg-slate-300'
                            }`}
                            style={{ width: `${bar.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'voting' && (
                  <div className="mt-6 rounded-lg border border-slate-200 p-5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Public Ballot · No login needed</span>
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        One vote per participant
                      </span>
                    </div>
                    <p className="mt-3 font-display text-base font-semibold text-slate-900">
                      Which topic should we cover first in Friday&apos;s workshop?
                    </p>
                    <div className="mt-4 space-y-2">
                      {[
                        'WebSocket scaling patterns',
                        'Database indexing strategies',
                        'Accessible component architecture',
                      ].map((choice, idx) => (
                        <div
                          key={choice}
                          className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm ${
                            idx === 0
                              ? 'border-indigo-300 bg-indigo-50/50 font-medium text-indigo-950'
                              : 'border-slate-200 text-slate-700'
                          }`}
                        >
                          <span>{choice}</span>
                          {idx === 0 && (
                            <Check className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'analytics' && (
                  <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: 'Total Polls', value: '18' },
                      { label: 'Active Polls', value: '6' },
                      { label: 'Closed Polls', value: '12' },
                      { label: 'Total Votes', value: '1,420' },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-lg border border-slate-200 p-4">
                        <p className="text-xs text-slate-500">{stat.label}</p>
                        <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-slate-900">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-8 sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Ready to Make Every Voice Count?
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Start creating polls and discover the power of real-time decisions.
              </p>
            </div>
            <Link
              to={user ? '/polls/new' : '/signup'}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-700 px-5 py-3 text-sm font-medium text-white shadow-xs hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Get Started with Quorum</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}
