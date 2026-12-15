import {
  Activity,
  BarChart3,
  CheckCircle2,
  Copy,
  ExternalLink,
  FolderClosed,
  Layers,
  ListChecks,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmModal } from '../components/ConfirmModal';
import { StatCard } from '../components/StatCard';
import { ToastBanner, type ToastMessage } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { extractErrorMessage, pollsApi } from '../services/api';
import type { Poll } from '../types/polling';

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function getLeadingShare(poll: Poll): number {
  if (poll.total_votes <= 0 || poll.options.length === 0) return 0;
  const maxOptionVotes = poll.options.reduce((max, opt) => Math.max(max, opt.vote_count), 0);
  return Math.round((maxOptionVotes / poll.total_votes) * 100);
}

export function DashboardPage() {
  const { user } = useAuth();
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'closed'>('all');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Poll | null>(null);
  const [deleting, setDeleting] = useState(false);

  const managementSectionRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const loadPolls = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const list = await pollsApi.list();
      setPolls(list);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load polls'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadPolls(false);
  }, [loadPolls]);

  const stats = useMemo(() => {
    const totalPolls = polls.length;
    const activePolls = polls.filter((p) => p.status === 'active').length;
    const closedPolls = polls.filter((p) => p.status === 'closed').length;
    const totalVotes = polls.reduce((sum, p) => sum + p.total_votes, 0);
    const activeRatio = totalPolls > 0 ? Math.round((activePolls / totalPolls) * 100) : 0;
    const avgVotes = totalPolls > 0 ? Math.round(totalVotes / totalPolls) : 0;
    return { totalPolls, activePolls, closedPolls, totalVotes, activeRatio, avgVotes };
  }, [polls]);

  const filteredPolls = useMemo(() => {
    const query = search.trim().toLowerCase();
    return polls.filter((poll) => {
      if (statusFilter !== 'all' && poll.status !== statusFilter) return false;
      if (
        query &&
        !poll.question.toLowerCase().includes(query) &&
        !poll.slug.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [polls, search, statusFilter]);

  const recentPolls = useMemo(() => polls.slice(0, 3), [polls]);

  const handleCopyShareLink = async (slug: string) => {
    const url = `${window.location.origin}/vote/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setToast({
        id: String(Date.now()),
        type: 'success',
        text: 'Public voting link copied to clipboard.',
      });
    } catch {
      setToast({
        id: String(Date.now()),
        type: 'error',
        text: 'Unable to copy automatically. Open poll details to copy.',
      });
    }
  };

  const handleToggleStatus = async (poll: Poll) => {
    try {
      const updated =
        poll.status === 'active'
          ? await pollsApi.close(poll.id)
          : await pollsApi.reopen(poll.id);
      setPolls((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setToast({
        id: String(Date.now()),
        type: 'success',
        text: updated.status === 'closed' ? 'Poll voting closed.' : 'Poll reopened for voting.',
      });
    } catch (err) {
      setToast({
        id: String(Date.now()),
        type: 'error',
        text: extractErrorMessage(err, 'Failed to update status'),
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await pollsApi.delete(deleteTarget.id);
      setPolls((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setToast({ id: String(Date.now()), type: 'success', text: 'Poll deleted permanently.' });
      setDeleteTarget(null);
    } catch (err) {
      setToast({
        id: String(Date.now()),
        type: 'error',
        text: extractErrorMessage(err, 'Failed to delete poll'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleJumpToActivePolls = () => {
    setStatusFilter('active');
    managementSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleJumpToManagePolls = () => {
    setStatusFilter('all');
    managementSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 200);
  };

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Creator';

  return (
    <DashboardLayout breadcrumb="Dashboard">
      {/* Dashboard Header */}
      <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Create interactive polls, share public links, and track real-time audience participation
            {user?.email ? ` · ${user.email}` : '.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void loadPolls(true)}
            disabled={loading || refreshing}
            aria-label="Refresh polls"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
          </button>

          <Link
            to="/polls/new"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create New Poll</span>
          </Link>
        </div>
      </div>

      {/* Statistics Section */}
      <section aria-label="Poll statistics" className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Polls"
          value={stats.totalPolls}
          sublabel={stats.totalPolls === 1 ? '1 poll created' : `${stats.totalPolls} polls created`}
          icon={Layers}
          tone="default"
          loading={loading}
        />
        <StatCard
          label="Active Polls"
          value={stats.activePolls}
          sublabel={stats.totalPolls > 0 ? `${stats.activeRatio}% accepting votes` : 'No active sessions'}
          icon={Activity}
          tone="success"
          loading={loading}
        />
        <StatCard
          label="Closed Polls"
          value={stats.closedPolls}
          sublabel="Archived voting sessions"
          icon={FolderClosed}
          tone="muted"
          loading={loading}
        />
        <StatCard
          label="Total Votes"
          value={stats.totalVotes}
          sublabel={
            stats.totalPolls > 0 ? `${stats.avgVotes} avg votes per poll` : 'Waiting for responses'
          }
          icon={Users}
          tone="accent"
          loading={loading}
        />
      </section>

      {/* Quick Actions Strip */}
      <section
        aria-label="Quick actions"
        className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5"
      >
        <span className="text-xs font-semibold tracking-wide text-slate-500">Quick Actions</span>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/polls/new"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100/70 transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create Poll</span>
          </Link>
          <button
            type="button"
            onClick={handleJumpToActivePolls}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            <span>View Active Polls</span>
          </button>
          <button
            type="button"
            onClick={handleJumpToManagePolls}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
          >
            <ListChecks className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Manage Polls</span>
          </button>
        </div>
      </section>

      {/* Recent Polls Highlights */}
      {!loading && recentPolls.length > 0 && (
        <section className="mt-8">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">Recent Polls</h2>
            <span className="text-xs text-slate-500">Latest activity from your workspace</span>
          </div>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            {recentPolls.map((poll) => {
              const leadShare = getLeadingShare(poll);
              return (
                <Link
                  key={poll.id}
                  to={`/polls/${poll.id}`}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          poll.status === 'active' ? 'text-emerald-700' : 'text-slate-600'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            poll.status === 'active' ? 'bg-emerald-600' : 'bg-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                        {poll.status === 'active' ? 'Active' : 'Closed'}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {poll.total_votes} {poll.total_votes === 1 ? 'vote' : 'votes'}
                      </span>
                    </div>

                    <p className="mt-2.5 line-clamp-2 font-display text-sm font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                      {poll.question}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{formatDate(poll.created_at)}</span>
                      <span className="font-mono tabular-nums">
                        {poll.total_votes > 0 ? `Lead ${leadShare}%` : `${poll.options.length} options`}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-700 transition-all duration-300"
                        style={{ width: `${leadShare}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Poll Management Section */}
      <section
        id="poll-management"
        ref={managementSectionRef}
        className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white"
      >
        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search polls by title or link slug..."
              aria-label="Search polls"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/80 py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-700/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter polls by status"
            className="inline-flex items-center gap-1 self-start rounded-lg bg-slate-100 p-1 sm:self-auto"
          >
            {(
              [
                { key: 'all', label: 'All Polls', count: stats.totalPolls },
                { key: 'active', label: 'Active', count: stats.activePolls },
                { key: 'closed', label: 'Closed', count: stats.closedPolls },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono tabular-nums text-slate-400">{tab.count}</span>
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="border-b border-red-100 bg-red-50/70 p-6 text-sm text-red-800">
            <p className="font-medium">{error}</p>
            <button
              type="button"
              onClick={() => void loadPolls(false)}
              className="mt-2 font-medium text-indigo-700 hover:underline"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="divide-y divide-slate-100" aria-label="Loading polls">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center justify-between gap-4 px-6 py-5">
                <div className="flex-1 max-w-md space-y-2.5">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="hidden sm:flex items-center gap-6">
                  <div className="h-4 w-14 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-10 animate-pulse rounded bg-slate-100" />
                  <div className="h-8 w-28 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPolls.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-display text-base font-semibold text-slate-900">
              {polls.length === 0 ? 'No polls created yet' : 'No matching polls found'}
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
              {polls.length === 0
                ? 'Create your first live poll to generate a public voting link and stream audience responses in real time.'
                : 'Try adjusting your search keywords or switching the status filter.'}
            </p>
            {polls.length === 0 ? (
              <Link
                to="/polls/new"
                className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create First Poll</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
                className="mt-5 inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Poll Cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredPolls.map((poll) => (
                <div key={poll.id} className="space-y-3 p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        poll.status === 'active' ? 'text-emerald-700' : 'text-slate-600'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          poll.status === 'active' ? 'bg-emerald-600' : 'bg-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      {poll.status === 'active' ? 'Active' : 'Closed'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {poll.total_votes} {poll.total_votes === 1 ? 'vote' : 'votes'} ·{' '}
                      {formatDate(poll.created_at)}
                    </span>
                  </div>

                  <Link
                    to={`/polls/${poll.id}`}
                    className="block font-display text-base font-semibold text-slate-900 hover:text-indigo-700"
                  >
                    {poll.question}
                  </Link>

                  <p className="truncate font-mono text-xs text-slate-500">
                    /vote/{poll.slug} · {poll.options.length} options
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopyShareLink(poll.slug)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Link</span>
                    </button>
                    <Link
                      to={`/results/${poll.id}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Results</span>
                    </Link>
                    <Link
                      to={`/polls/${poll.id}/edit`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(poll)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {poll.status === 'active' ? (
                        <>
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Close</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reopen</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(poll)}
                      aria-label={`Delete ${poll.question}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Poll Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-medium text-slate-500">
                    <th className="py-3 pl-6 pr-4">Poll Title</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Total Votes</th>
                    <th className="py-3 px-4 whitespace-nowrap">Created</th>
                    <th className="py-3 pl-4 pr-6 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredPolls.map((poll) => (
                    <tr key={poll.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="max-w-md py-4 pl-6 pr-4">
                        <Link
                          to={`/polls/${poll.id}`}
                          className="line-clamp-1 font-medium text-slate-900 hover:text-indigo-700 transition-colors"
                        >
                          {poll.question}
                        </Link>
                        <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
                          /vote/{poll.slug} · {poll.options.length} options
                        </p>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            poll.status === 'active' ? 'text-emerald-700' : 'text-slate-600'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              poll.status === 'active' ? 'bg-emerald-600' : 'bg-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                          {poll.status === 'active' ? 'Active' : 'Closed'}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {poll.total_votes}
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(poll.created_at)}
                      </td>
                      <td className="py-4 pl-4 pr-6 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopyShareLink(poll.slug)}
                            title="Copy public voting link"
                            aria-label={`Copy voting link for ${poll.question}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <Link
                            to={`/vote/${poll.slug}`}
                            title="Open public voting page"
                            aria-label={`Open voting page for ${poll.question}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/results/${poll.id}`}
                            title="View live results"
                            aria-label={`View live results for ${poll.question}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-700 transition-colors"
                          >
                            <BarChart3 className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/polls/${poll.id}/edit`}
                            title="Edit poll"
                            aria-label={`Edit ${poll.question}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(poll)}
                            title={poll.status === 'active' ? 'Close voting' : 'Reopen voting'}
                            aria-label={poll.status === 'active' ? 'Close voting' : 'Reopen voting'}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                          >
                            {poll.status === 'active' ? (
                              <Lock className="h-4 w-4" />
                            ) : (
                              <Unlock className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(poll)}
                            title="Delete poll"
                            aria-label={`Delete ${poll.question}`}
                            className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete this poll?"
        description={`"${deleteTarget?.question ?? ''}" and all recorded votes will be permanently removed. This action cannot be undone.`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </DashboardLayout>
  );
}
