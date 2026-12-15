import { ArrowLeft, ExternalLink, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LiveResultsPanel } from '../components/LiveResultsPanel';
import { useAuth } from '../context/AuthContext';
import { useLivePollResults } from '../hooks/useLivePollResults';
import { extractErrorMessage, pollsApi } from '../services/api';

export function LiveResultsPage() {
  const { id, slug } = useParams<{ id?: string; slug?: string }>();
  const { user } = useAuth();

  const [resolvedPollId, setResolvedPollId] = useState<string | undefined>(id);
  const [resolving, setResolving] = useState(Boolean(slug) && !id);
  const [resolveError, setResolveError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      setResolvedPollId(id);
      setResolving(false);
      setResolveError(null);
      return;
    }
    if (!slug) return;

    let active = true;
    setResolving(true);
    setResolveError(null);
    pollsApi
      .getPublicBySlug(slug)
      .then((data) => {
        if (!active) return;
        setResolvedPollId(data.poll.id);
      })
      .catch((err) => {
        if (!active) return;
        setResolveError(extractErrorMessage(err, 'Unable to locate live results for this poll.'));
      })
      .finally(() => {
        if (active) setResolving(false);
      });

    return () => {
      active = false;
    };
  }, [id, slug]);

  const { results, loading, error, wsStatus, refreshSnapshot } = useLivePollResults(resolvedPollId);
  const activeError = resolveError || error;
  const isLoading = resolving || loading;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-6 px-6 py-4">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Quorum
          </Link>
          <div className="flex items-center gap-4 text-sm">
            {user && (
              <Link to="/dashboard" className="font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0">
                Dashboard
              </Link>
            )}
            {results && results.status === 'active' && (
              <Link
                to={`/vote/${results.slug}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Vote Now</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 flex items-center justify-between gap-4">
            <Link
              to={user ? '/dashboard' : '/'}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{user ? 'Back to Dashboard' : 'Back to Home'}</span>
            </Link>

            {resolvedPollId && (
              <button
                type="button"
                onClick={() => void refreshSnapshot()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sync</span>
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
              <div className="h-6 w-2/3 animate-pulse rounded bg-slate-200" />
              <div className="h-8 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-8 w-full animate-pulse rounded bg-slate-100" />
            </div>
          ) : activeError || !results ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <h1 className="font-display text-xl font-bold text-slate-900">Results Not Found</h1>
              <p className="mt-2 text-sm text-slate-600">
                {activeError || 'Unable to locate live results for this poll.'}
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                {resolvedPollId && (
                  <button
                    type="button"
                    onClick={() => void refreshSnapshot()}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Retry
                  </button>
                )}
                <Link
                  to="/"
                  className="inline-flex rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
                >
                  Return Home
                </Link>
              </div>
            </div>
          ) : (
            <LiveResultsPanel results={results} wsStatus={wsStatus} />
          )}
        </div>
      </main>
    </div>
  );
}
