import { BarChart3, CheckCircle2, Lock } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LiveResultsPanel } from '../components/LiveResultsPanel';
import { useLivePollResults } from '../hooks/useLivePollResults';
import { extractErrorMessage, pollsApi } from '../services/api';
import type { Poll, PollResultsPayload } from '../types/polling';
import { getRecordedVoteForPoll, saveRecordedVoteForPoll } from '../utils/validation';

export function PublicVotePage() {
  const { slug } = useParams<{ slug: string }>();

  const [poll, setPoll] = useState<Poll | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedOption, setSelectedOption] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [votedOptionId, setVotedOptionId] = useState<string | null>(null);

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

  // Connect to /api/ws/polls/:id using poll.id (required by Go backend)
  const { results, setResults, wsStatus } = useLivePollResults(poll?.id, {
    onEvent: handleLiveEvent,
  });

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError(null);
    setSubmitError(null);
    setSelectedOption('');
    setHasVoted(false);
    setVotedOptionId(null);

    pollsApi
      .getPublicBySlug(slug)
      .then((data) => {
        if (!active) return;
        setPoll(data.poll);
        const savedOption = getRecordedVoteForPoll(data.poll.id);
        const validSaved =
          savedOption && data.poll.options.some((o) => o.id === savedOption) ? savedOption : null;
        const alreadyVoted = Boolean(data.has_voted) || Boolean(validSaved);
        const chosenOption = data.voted_option_id ?? validSaved;
        setHasVoted(alreadyVoted);
        setVotedOptionId(chosenOption);
        if (chosenOption) {
          setSelectedOption(chosenOption);
        }
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(extractErrorMessage(err, 'This poll could not be found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!slug || !selectedOption) {
      setSubmitError('Please select an option before submitting.');
      return;
    }
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await pollsApi.castVote(slug, selectedOption);
      const chosen = res.voted_option_id ?? selectedOption;
      if (poll?.id) {
        saveRecordedVoteForPoll(poll.id, chosen);
      }
      if (res.results) {
        setResults(res.results);
      }
      setVotedOptionId(chosen);
      setHasVoted(true);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to submit vote');
      setSubmitError(msg);
      if (msg.toLowerCase().includes('already voted')) {
        if (poll?.id && selectedOption) {
          saveRecordedVoteForPoll(poll.id, selectedOption);
          setVotedOptionId((prev) => prev || selectedOption);
        }
        setHasVoted(true);
      } else if (msg.toLowerCase().includes('closed')) {
        setPoll((prev) => (prev ? { ...prev, status: 'closed' } : prev));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-6 px-6 py-4">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Quorum
          </Link>
          {poll && (
            <Link
              to={`/results/${poll.id}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:text-indigo-800 whitespace-nowrap shrink-0"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>View Live Results</span>
            </Link>
          )}
        </div>
      </header>

      <main className="flex-1 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-2xl">
          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
              <div className="h-6 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-12 w-full animate-pulse rounded bg-slate-100" />
            </div>
          ) : error || !poll ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <h1 className="font-display text-xl font-bold text-slate-900">Poll Unavailable</h1>
              <p className="mt-2 text-sm text-slate-600">{error || 'Poll not found.'}</p>
              <Link
                to="/"
                className="mt-5 inline-flex rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800"
              >
                Go Home
              </Link>
            </div>
          ) : hasVoted ? (
            <div className="space-y-6">
              <div className="rounded-xl border border-emerald-200 bg-white p-6">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                  <div>
                    <h1 className="font-display text-lg font-semibold text-slate-900">
                      Your vote has been recorded
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      One vote per participant is enforced. Live results below update automatically
                      as more votes arrive.
                    </p>
                  </div>
                </div>
              </div>

              {results ? (
                <LiveResultsPanel
                  results={results}
                  wsStatus={wsStatus}
                  highlightOptionId={votedOptionId}
                />
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
                  <div className="h-6 w-2/3 animate-pulse rounded bg-slate-200" />
                  <div className="h-8 w-full animate-pulse rounded bg-slate-100" />
                </div>
              )}
            </div>
          ) : poll.status === 'closed' ? (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-8">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>Voting Closed</span>
                </div>
                <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-900">
                  {poll.question}
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  This poll is no longer accepting new votes. Final results are shown below.
                </p>
                <Link
                  to={`/results/${poll.id}`}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-800"
                >
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                  <span>Open Full Results View</span>
                </Link>
              </div>
              {results && <LiveResultsPanel results={results} wsStatus={wsStatus} />}
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
            >
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-emerald-700">Voting Open</span>
                <span aria-hidden="true">·</span>
                <span>Select one option</span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-slate-900 text-balance">
                {poll.question}
              </h1>

              {submitError && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {submitError}
                </div>
              )}

              <fieldset className="mt-6 space-y-3">
                <legend className="sr-only">Poll answer options</legend>
                {poll.options.map((opt) => {
                  const checked = selectedOption === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3.5 transition-colors ${
                        checked
                          ? 'border-indigo-700 bg-indigo-50/50 text-slate-900'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="poll-option"
                        value={opt.id}
                        checked={checked}
                        onChange={() => setSelectedOption(opt.id)}
                        className="h-4 w-4 text-indigo-700 focus:ring-indigo-700"
                      />
                      <span className="text-sm sm:text-base font-medium">{opt.text}</span>
                    </label>
                  );
                })}
              </fieldset>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                <Link
                  to={`/results/${poll.id}`}
                  className="text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Skip to live results
                </Link>
                <button
                  type="submit"
                  disabled={submitting || !selectedOption}
                  className="rounded-lg bg-indigo-700 px-6 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 disabled:opacity-50 transition-colors"
                >
                  {submitting ? 'Submitting Vote...' : 'Submit Vote'}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
