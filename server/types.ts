export type PollStatus = 'active' | 'closed';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface PollOption {
  id: string;
  text: string;
  vote_count: number;
}

export interface PollRecord {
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

export interface VoteRecord {
  id: string;
  poll_id: string;
  option_id: string;
  participant_id: string;
  created_at: string;
}

export interface OptionResult {
  id: string;
  text: string;
  vote_count: number;
  percentage: number;
}

export interface PollResultsPayload {
  poll_id: string;
  slug: string;
  question: string;
  status: PollStatus;
  total_votes: number;
  options: OptionResult[];
  last_updated: string;
}
