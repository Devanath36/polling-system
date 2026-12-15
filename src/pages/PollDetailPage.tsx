import { ArrowLeft, BarChart3, Check, Copy, ExternalLink, Lock, Pencil, RefreshCw, Trash2, Unlock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmModal } from '../components/ConfirmModal';
import { LiveResultsPanel } from '../components/LiveResultsPanel';
import { ToastBanner, type ToastMessage } from '../components/Toast';
import { useLivePollResults } from '../hooks/useLivePollResults';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { extractErrorMessage, pollsApi } from '../services/api';
import type { Poll, PollResultsPayload } from '../types/polling';

export function PollDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [poll, setPoll] = useState<Poll | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleLiveEvent = useCallback((payload: PollResultsPayload) => {
    setPoll((prev) => {
      if (!prev || prev.id !== payload.poll_id) return prev;
      return {
        ...prev,
        question: payload.question,
        status: payload.status,
        total_votes: payload.total_votes,
        updated_at: payload.last_updated || prev.updated_at,
        options: payload.options.map((o) => ({
          id: o.id,
          text: o.text,
          vote_count: o.vote_count,
        })),
      };
    });
  }, []);

  const { results, wsStatus, refreshSnapshot } = useLivePollResults(id, {
    onEvent: handleLiveEvent,
  });

  const loadPoll = useCallback(
    async (isRefresh = false) => {
      if (!id) return;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const data = await pollsApi.get(id);
        setPoll(data);
        setError(null);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load poll details'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    void loadPoll(false);
  }, [loadPoll]);

  const shareUrl = poll ? `${window.location.origin}/vote/${poll.slug}` : '';

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setToast({ id: String(Date.now()), type: 'success', text: 'Voting link copied to clipboard.' });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setToast({ id: String(Date.now()), type: 'error', text: 'Failed to copy link.' });
    }
  };

  const handleToggleStatus = async () => {
    if (!poll) return;
    setToggling(true);
    try {
      const updated =
        poll.status === 'active'
          ? await pollsApi.close(poll.id)
          : await pollsApi.reopen(poll.id);
      setPoll(updated);
      await refreshSnapshot();
      setToast({
        id: String(Date.now()),
        type: 'success',
        text: updated.status === 'closed' ? 'Voting closed.' : 'Voting reopened.',
      });
    } catch (err) {
      setToast({ id: String(Date.now()), type: 'error', text: extractErrorMessage(err) });
    } finally {
      setToggling(false);
    }
  };

  const handleDelete = async () => {
    if (!poll) return;
    setDeleting(true);
    try {
      await pollsApi.delete(poll.id);
      navigate('/dashboard');
    } catch (err) {
      setToast({ id: String(Date.now()), type: 'error', text: extractErrorMessage(err) });
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      breadcrumb="Dashboard / Poll Management"
      action={
        poll && (
          <Link
            to={`/results/${poll.id}`}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>Presenter View</span>
          </Link>
        )
      }
    >
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>

        {poll && (
          <button
            type="button"
            onClick={() => {
              void loadPoll(true);
              void refreshSnapshot();
            }}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
          <div className="h-6 w-2/3 animate-pulse rounded bg-slate-200" />
          <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
        </div>
      ) : error || !poll ? (
        <div className="rounded-xl border border-red-200 bg-white p-6 text-sm text-red-700">
          {error || 'Poll not found'}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Management Header & Share Link */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span
                    className={
                      poll.status === 'active'
                        ? 'font-medium text-emerald-700'
                        : 'font-medium text-slate-600'
                    }
                  >
                    {poll.status === 'active' ? 'Active' : 'Closed'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Created {new Date(poll.created_at).toLocaleDateString()}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Updated {new Date(poll.updated_at).toLocaleTimeString()}
                  </span>
                </div>
                <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900">
                  {poll.question}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  to={`/polls/${poll.id}/edit`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </Link>
                <button
                  type="button"
                  onClick={handleToggleStatus}
                  disabled={toggling}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  {poll.status === 'active' ? (
                    <>
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Close Voting</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reopen Voting</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-6">
              <label htmlFor="share-link-input" className="block text-xs font-medium text-slate-500">
                Public Voting Link (No login required for participants)
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id="share-link-input"
                  type="text"
                  readOnly
                  value={shareUrl}
                  onClick={(e) => e.currentTarget.select()}
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-700 focus:outline-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy Link'}</span>
                  </button>
                  <Link
                    to={`/vote/${poll.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Vote Page</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Real-Time Results Stream */}
          {results && <LiveResultsPanel results={results} wsStatus={wsStatus} />}
        </div>
      )}

      <ConfirmModal
        open={deleteOpen}
        title="Delete this poll?"
        description="All options and recorded votes will be deleted permanently."
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </DashboardLayout>
  );
}
