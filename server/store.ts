import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { PollOption, PollRecord, PollStatus, UserRecord, VoteRecord } from './types.js';

interface DatabaseSchema {
  users: UserRecord[];
  polls: PollRecord[];
  votes: VoteRecord[];
}

export class StoreError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export class PersistentStore {
  private filePath: string;
  private data: DatabaseSchema;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(filePath: string) {
    this.filePath = path.resolve(filePath);
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (fs.existsSync(this.filePath)) {
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      this.data = JSON.parse(raw) as DatabaseSchema;
    } else {
      this.data = { users: [], polls: [], votes: [] };
      this.persistSync();
    }
  }

  private persistSync(): void {
    const tmpPath = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, this.filePath);
  }

  private enqueue<T>(fn: () => T): Promise<T> {
    const next = this.writeQueue.then(() => {
      const result = fn();
      this.persistSync();
      return result;
    });
    this.writeQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  // --- Users ---
  async createUser(name: string, email: string, passwordHash: string): Promise<UserRecord> {
    return this.enqueue(() => {
      const normalized = email.trim().toLowerCase();
      if (this.data.users.some((u) => u.email === normalized)) {
        throw new StoreError('An account with this email already exists', 409);
      }
      const user: UserRecord = {
        id: crypto.randomUUID(),
        name: name.trim(),
        email: normalized,
        password_hash: passwordHash,
        created_at: new Date().toISOString(),
      };
      this.data.users.push(user);
      return { ...user };
    });
  }

  findUserByEmail(email: string): UserRecord | undefined {
    const normalized = email.trim().toLowerCase();
    const user = this.data.users.find((u) => u.email === normalized);
    return user ? { ...user } : undefined;
  }

  findUserById(id: string): UserRecord | undefined {
    const user = this.data.users.find((u) => u.id === id);
    return user ? { ...user } : undefined;
  }

  // --- Polls ---
  async createPoll(ownerId: string, question: string, optionTexts: string[]): Promise<PollRecord> {
    return this.enqueue(() => {
      const now = new Date().toISOString();
      const options: PollOption[] = optionTexts.map((text) => ({
        id: crypto.randomUUID(),
        text,
        vote_count: 0,
      }));
      const slug = this.generateUniqueSlug(question);
      const poll: PollRecord = {
        id: crypto.randomUUID(),
        owner_id: ownerId,
        slug,
        question,
        options,
        status: 'active',
        total_votes: 0,
        created_at: now,
        updated_at: now,
      };
      this.data.polls.push(poll);
      return structuredClone(poll);
    });
  }

  listPollsByOwner(ownerId: string): PollRecord[] {
    return this.data.polls
      .filter((p) => p.owner_id === ownerId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((p) => structuredClone(p));
  }

  findPollById(id: string): PollRecord | undefined {
    const p = this.data.polls.find((item) => item.id === id);
    return p ? structuredClone(p) : undefined;
  }

  findPollBySlug(slug: string): PollRecord | undefined {
    const p = this.data.polls.find((item) => item.slug === slug);
    return p ? structuredClone(p) : undefined;
  }

  async updatePoll(
    id: string,
    ownerId: string,
    question: string,
    optionTexts: string[],
    status?: PollStatus
  ): Promise<PollRecord> {
    return this.enqueue(() => {
      const poll = this.data.polls.find((p) => p.id === id);
      if (!poll) throw new StoreError('Poll not found', 404);
      if (poll.owner_id !== ownerId) throw new StoreError('You do not have permission to access this poll', 403);

      const usedExisting = new Set<number>();
      const existingByLower = new Map<string, number>();
      poll.options.forEach((opt, idx) => {
        existingByLower.set(opt.text.trim().toLowerCase(), idx);
      });

      const nextOptions: Array<PollOption | null> = optionTexts.map((text) => {
        const matchIdx = existingByLower.get(text.toLowerCase());
        if (matchIdx !== undefined && !usedExisting.has(matchIdx)) {
          usedExisting.add(matchIdx);
          const existing = poll.options[matchIdx];
          return { id: existing.id, text, vote_count: existing.vote_count };
        }
        return null;
      });

      const resolvedOptions: PollOption[] = nextOptions.map((opt, idx) => {
        if (opt) return opt;
        const fallback = poll.options[idx];
        if (fallback && !usedExisting.has(idx)) {
          usedExisting.add(idx);
          return { id: fallback.id, text: optionTexts[idx], vote_count: fallback.vote_count };
        }
        return { id: crypto.randomUUID(), text: optionTexts[idx], vote_count: 0 };
      });

      const totalVotes = resolvedOptions.reduce((sum, opt) => sum + opt.vote_count, 0);
      poll.question = question;
      poll.options = resolvedOptions;
      poll.total_votes = totalVotes;
      if (status === 'active' || status === 'closed') {
        poll.status = status;
      }
      poll.updated_at = new Date().toISOString();
      return structuredClone(poll);
    });
  }

  async setPollStatus(id: string, ownerId: string, status: PollStatus): Promise<PollRecord> {
    return this.enqueue(() => {
      const poll = this.data.polls.find((p) => p.id === id);
      if (!poll) throw new StoreError('Poll not found', 404);
      if (poll.owner_id !== ownerId) throw new StoreError('You do not have permission to access this poll', 403);
      poll.status = status;
      poll.updated_at = new Date().toISOString();
      return structuredClone(poll);
    });
  }

  async deletePoll(id: string, ownerId: string): Promise<void> {
    return this.enqueue(() => {
      const idx = this.data.polls.findIndex((p) => p.id === id);
      if (idx === -1) throw new StoreError('Poll not found', 404);
      if (this.data.polls[idx].owner_id !== ownerId) {
        throw new StoreError('You do not have permission to access this poll', 403);
      }
      this.data.polls.splice(idx, 1);
      this.data.votes = this.data.votes.filter((v) => v.poll_id !== id);
    });
  }

  // --- Votes ---
  hasVoted(pollId: string, participantId: string): string | null {
    const found = this.data.votes.find((v) => v.poll_id === pollId && v.participant_id === participantId);
    return found ? found.option_id : null;
  }

  async castVote(slug: string, optionId: string, participantId: string): Promise<PollRecord> {
    return this.enqueue(() => {
      const poll = this.data.polls.find((p) => p.slug === slug);
      if (!poll) throw new StoreError('Poll not found', 404);
      if (poll.status !== 'active') throw new StoreError('Voting is closed for this poll', 409);

      const option = poll.options.find((o) => o.id === optionId);
      if (!option) throw new StoreError('Selected option does not belong to this poll', 400);

      // Unique constraint (poll_id, participant_id)
      const duplicate = this.data.votes.some(
        (v) => v.poll_id === poll.id && v.participant_id === participantId
      );
      if (duplicate) {
        throw new StoreError('You have already voted on this poll', 409);
      }

      this.data.votes.push({
        id: crypto.randomUUID(),
        poll_id: poll.id,
        option_id: optionId,
        participant_id: participantId,
        created_at: new Date().toISOString(),
      });

      option.vote_count += 1;
      poll.total_votes += 1;
      poll.updated_at = new Date().toISOString();
      return structuredClone(poll);
    });
  }

  private generateUniqueSlug(question: string): string {
    const base =
      question
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 36) || 'poll';

    let candidate = `${base}-${crypto.randomBytes(3).toString('hex')}`;
    while (this.data.polls.some((p) => p.slug === candidate)) {
      candidate = `${base}-${crypto.randomBytes(3).toString('hex')}`;
    }
    return candidate;
  }
}
