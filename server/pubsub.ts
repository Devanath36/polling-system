import { EventEmitter } from 'events';
import type { PollRecord, PollResultsPayload } from './types.js';

/**
 * Redis-compatible atomic live counter & Pub/Sub event engine.
 * Maintains live per-option vote counters, reconciles against persistent storage
 * on cache miss, and fans out real-time poll updates to WebSocket subscribers.
 */
export class LivePubSubEngine {
  private emitter = new EventEmitter();
  private optionCounts = new Map<string, Map<string, number>>();
  private totalCounts = new Map<string, number>();

  constructor() {
    this.emitter.setMaxListeners(500);
  }

  channelName(pollId: string): string {
    return `poll:updates:${pollId}`;
  }

  reconcilePoll(poll: PollRecord): void {
    const map = new Map<string, number>();
    let total = 0;
    for (const opt of poll.options) {
      map.set(opt.id, opt.vote_count);
      total += opt.vote_count;
    }
    this.optionCounts.set(poll.id, map);
    this.totalCounts.set(poll.id, total);
  }

  incrementVote(poll: PollRecord, optionId: string): void {
    const existing = this.optionCounts.get(poll.id);
    if (!existing) {
      this.reconcilePoll(poll);
      return;
    }
    existing.set(optionId, (existing.get(optionId) ?? 0) + 1);
    this.totalCounts.set(poll.id, (this.totalCounts.get(poll.id) ?? 0) + 1);
  }

  hydratePoll(poll: PollRecord): PollRecord {
    const cached = this.optionCounts.get(poll.id);
    if (!cached) {
      this.reconcilePoll(poll);
      return poll;
    }
    const hydratedOptions = poll.options.map((opt) => ({
      ...opt,
      vote_count: cached.get(opt.id) ?? opt.vote_count,
    }));
    const total = this.totalCounts.get(poll.id) ?? poll.total_votes;
    return {
      ...poll,
      options: hydratedOptions,
      total_votes: total,
    };
  }

  buildResultsPayload(poll: PollRecord): PollResultsPayload {
    const hydrated = this.hydratePoll(poll);
    const total = hydrated.total_votes;
    return {
      poll_id: hydrated.id,
      slug: hydrated.slug,
      question: hydrated.question,
      status: hydrated.status,
      total_votes: total,
      options: hydrated.options.map((opt) => ({
        id: opt.id,
        text: opt.text,
        vote_count: opt.vote_count,
        percentage: total > 0 ? Math.round((opt.vote_count / total) * 1000) / 10 : 0,
      })),
      last_updated: new Date().toISOString(),
    };
  }

  publish(pollId: string, payload: PollResultsPayload): void {
    this.emitter.emit(this.channelName(pollId), payload);
  }

  subscribe(pollId: string, listener: (payload: PollResultsPayload) => void): () => void {
    const channel = this.channelName(pollId);
    this.emitter.on(channel, listener);
    return () => {
      this.emitter.off(channel, listener);
    };
  }

  deletePoll(pollId: string): void {
    this.optionCounts.delete(pollId);
    this.totalCounts.delete(pollId);
  }
}
