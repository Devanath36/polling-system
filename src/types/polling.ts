export type PollStatus = 'active' | 'closed';

export type PollEventType =
  | 'poll.snapshot'
  | 'vote.recorded'
  | 'poll.updated'
  | 'poll.closed'
  | 'poll.reopened';

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface MeResponse {
  user: User;
  token?: string;
}

export interface PollOption {
  id: string;
  text: string;
  vote_count: number;
}

export interface Poll {
  id: string;
  owner_id: string;
  slug: string;
  question: string;
  options: PollOption[];
  status: PollStatus;
  total_votes: number;
  created_at: string;
  updated_at: string;
}

export interface OptionResult {
  id: string;
  text: string;
  vote_count: number;
  percentage: number;
}

export interface PollResultsPayload {
  event?: PollEventType;
  poll_id: string;
  slug: string;
  question: string;
  status: PollStatus;
  total_votes: number;
  options: OptionResult[];
  last_updated: string;
}

export interface PublicPollResponse {
  poll: Poll;
  has_voted?: boolean;
  voted_option_id?: string | null;
}

export interface CastVoteResponse {
  message: string;
  voted_option_id?: string;
  results: PollResultsPayload;
}

export interface HealthResponse {
  status: string;
  mongodb?: string;
  redis?: string;
  redis_latency_ms?: number;
  service?: string;
  timestamp?: string;
}
