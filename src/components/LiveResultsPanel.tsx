import { Lock, Radio, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import type { SocketStatus } from '../hooks/useLivePollResults';
import type { PollResultsPayload } from '../types/polling';
import { AnimatedDecimal, NumberTicker } from './NumberTicker';

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function LiveResultsPanel({
  results,
  wsStatus,
  highlightOptionId,
}: {
  results: PollResultsPayload;
  wsStatus: SocketStatus;
  highlightOptionId?: string | null;
}) {
  const maxVotes = results.options.reduce((max, opt) => Math.max(max, opt.vote_count), 0);

  const prevPollIdRef = useRef<string>(results.poll_id);
  const prevCountsRef = useRef<Record<string, number>>({});
  const hasMountedRef = useRef(false);
  const [recentDeltas, setRecentDeltas] = useState<Record<string, number>>({});

  useEffect(() => {
    if (prevPollIdRef.current !== results.poll_id) {
      prevPollIdRef.current = results.poll_id;
      prevCountsRef.current = {};
      hasMountedRef.current = false;
      setRecentDeltas({});
    }

    const nextCounts: Record<string, number> = {};
    const deltas: Record<string, number> = {};
    for (const opt of results.options) {
      nextCounts[opt.id] = opt.vote_count;
      const prev = prevCountsRef.current[opt.id];
      if (hasMountedRef.current && typeof prev === 'number' && opt.vote_count > prev) {
        deltas[opt.id] = opt.vote_count - prev;
      }
    }
    prevCountsRef.current = nextCounts;
    hasMountedRef.current = true;

    if (Object.keys(deltas).length === 0) return;

    setRecentDeltas((current) => ({ ...current, ...deltas }));
    const timer = window.setTimeout(() => {
      setRecentDeltas((current) => {
        const copy = { ...current };
        for (const id of Object.keys(deltas)) {
          delete copy[id];
        }
        return copy;
      });
    }, 1400);

    return () => window.clearTimeout(timer);
  }, [results.poll_id, results.options]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {results.status === 'active' ? (
            <span className="font-medium text-emerald-700">Voting Open</span>
          ) : (
            <span className="inline-flex items-center gap-1 font-medium text-slate-600">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Voting Closed
            </span>
          )}
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-baseline gap-1 font-mono tabular-nums font-medium text-slate-900">
            <NumberTicker value={results.total_votes} />
            <span>{results.total_votes === 1 ? 'vote' : 'votes'}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            Updated {formatTime(results.last_updated)}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          {wsStatus === 'connected' ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 whitespace-nowrap">
              <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
              <span>Live updates connected</span>
            </span>
          ) : wsStatus === 'connecting' ? (
            <span className="inline-flex items-center gap-1.5 text-slate-600 whitespace-nowrap">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Connecting stream</span>
            </span>
          ) : wsStatus === 'error' ? (
            <span className="inline-flex items-center gap-1.5 text-red-700 whitespace-nowrap">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Stream interrupted · retrying</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-amber-700 whitespace-nowrap">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Reconnecting stream</span>
            </span>
          )}
        </div>
      </div>

      <h2 className="mt-6 font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
        {results.question}
      </h2>

      <div className="mt-6 space-y-5">
        {results.options.map((opt) => {
          const isLeader = maxVotes > 0 && opt.vote_count === maxVotes;
          const isSelectedByVoter = highlightOptionId === opt.id;
          const delta = recentDeltas[opt.id];

          return (
            <div key={opt.id} className="space-y-2">
              <div className="flex items-baseline justify-between gap-4">
                <div className="min-w-0 flex items-baseline gap-2">
                  <span className="text-sm sm:text-base font-medium text-slate-900">
                    {opt.text}
                  </span>
                  {isSelectedByVoter && (
                    <span className="text-xs font-medium text-indigo-700 whitespace-nowrap">
                      · Your vote
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-3 shrink-0 font-mono tabular-nums">
                  <span className="inline-flex items-baseline gap-1 text-xs text-slate-500">
                    <AnimatePresence initial={false}>
                      {delta && delta > 0 && (
                        <motion.span
                          key={`delta-${opt.id}-${opt.vote_count}`}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.22 }}
                          className="font-semibold text-emerald-700"
                        >
                          +{delta}
                        </motion.span>
                      )}
                    </AnimatePresence>
                    <NumberTicker value={opt.vote_count} />
                    <span>{opt.vote_count === 1 ? 'vote' : 'votes'}</span>
                  </span>
                  <AnimatedDecimal
                    value={opt.percentage}
                    decimals={1}
                    suffix="%"
                    className="w-14 text-right text-sm font-semibold text-slate-900"
                  />
                </div>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${
                    isLeader ? 'bg-indigo-700' : 'bg-slate-300'
                  }`}
                  style={{ width: `${Math.max(opt.percentage, opt.vote_count > 0 ? 2 : 0)}%` }}
                  role="progressbar"
                  aria-valuenow={opt.percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${opt.text}: ${opt.percentage}%`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {results.total_votes === 0 && (
        <div className="mt-8 flex items-center gap-2.5 border-t border-slate-100 pt-5 text-sm text-slate-500">
          <Radio className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
          <span>Waiting for the first participant vote. Results appear automatically as votes arrive.</span>
        </div>
      )}
    </div>
  );
}
