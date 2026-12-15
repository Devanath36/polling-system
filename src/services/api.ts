import axios from 'axios';
import type {
  AuthResponse,
  CastVoteResponse,
  HealthResponse,
  MeResponse,
  Poll,
  PollResultsPayload,
  PollStatus,
  PublicPollResponse,
} from '../types/polling';

const PARTICIPANT_ID_KEY = 'quorum_participant_id';
export const REQUEST_TIMEOUT_MS = 15_000;

function readEnv(key: string): string | undefined {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return env?.[key]?.trim() || undefined;
}

export const API_BASE_URL = (readEnv('VITE_API_BASE_URL') || '/api').replace(/\/+$/, '');
export const WS_BASE_URL = readEnv('VITE_WS_BASE_URL');

let inMemoryToken: string | null = null;
let inMemoryParticipantId: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

function readStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (value) {
      window.localStorage.setItem(key, value);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access restrictions
  }
}

export function getApiToken(): string | null {
  return inMemoryToken;
}

export function setApiToken(token: string | null): void {
  inMemoryToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function getParticipantId(): string {
  if (!inMemoryParticipantId) {
    const stored = readStorage(PARTICIPANT_ID_KEY);
    if (stored) {
      inMemoryParticipantId = stored;
    } else {
      const generated =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `p-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      inMemoryParticipantId = generated;
      writeStorage(PARTICIPANT_ID_KEY, generated);
    }
  }
  return inMemoryParticipantId;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getApiToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['X-Participant-Id'] = getParticipantId();
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const url = error.config?.url || '';
      const isAuthEndpoint =
        url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/me');
      if (!isAuthEndpoint && getApiToken()) {
        setApiToken(null);
        unauthorizedHandler?.();
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown, fallback = 'An unexpected error occurred'): string {
  if (axios.isAxiosError(err)) {
    if (err.code === 'ECONNABORTED' || err.message.toLowerCase().includes('timeout')) {
      return 'Request timed out. Please verify your connection and try again.';
    }
    if (!err.response) {
      return 'Unable to reach the server. Please check your network connection.';
    }
    const data = err.response.data as { error?: string; message?: string } | undefined;
    if (data?.error) return data.error;
    if (data?.message) return data.message;
    if (err.message) return err.message;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export const authApi = {
  register: async (name: string, email: string, password: string): Promise<AuthResponse> => {
    const res = await api.post<AuthResponse>('/auth/register', { name, email, password });
    return res.data;
  },
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const res = await api.post<AuthResponse>('/auth/login', { email, password });
    return res.data;
  },
  logout: async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      // Ignore 404 if connected to an older backend build without POST /auth/logout.
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        return;
      }
    }
  },
  me: async (): Promise<MeResponse> => {
    const res = await api.get<MeResponse>('/auth/me');
    return res.data;
  },
};

export const pollsApi = {
  list: async (): Promise<Poll[]> => {
    const res = await api.get<{ polls: Poll[] }>('/polls');
    return Array.isArray(res.data.polls) ? res.data.polls : [];
  },
  get: async (id: string): Promise<Poll> => {
    const res = await api.get<{ poll: Poll }>(`/polls/${encodeURIComponent(id)}`);
    return res.data.poll;
  },
  create: async (question: string, options: string[]): Promise<Poll> => {
    const res = await api.post<{ poll: Poll }>('/polls', { question, options });
    return res.data.poll;
  },
  update: async (
    id: string,
    question: string,
    options: string[],
    status?: PollStatus
  ): Promise<Poll> => {
    const res = await api.put<{ poll: Poll }>(`/polls/${encodeURIComponent(id)}`, {
      question,
      options,
      status,
    });
    return res.data.poll;
  },
  close: async (id: string): Promise<Poll> => {
    const res = await api.post<{ poll: Poll }>(`/polls/${encodeURIComponent(id)}/close`);
    return res.data.poll;
  },
  reopen: async (id: string): Promise<Poll> => {
    const res = await api.post<{ poll: Poll }>(`/polls/${encodeURIComponent(id)}/reopen`);
    return res.data.poll;
  },
  delete: async (id: string): Promise<void> => {
    await api.delete(`/polls/${encodeURIComponent(id)}`);
  },
  getPublicBySlug: async (slug: string): Promise<PublicPollResponse> => {
    const res = await api.get<PublicPollResponse>(`/public/polls/${encodeURIComponent(slug)}`);
    return res.data;
  },
  castVote: async (slug: string, optionId: string): Promise<CastVoteResponse> => {
    const res = await api.post<CastVoteResponse>(
      `/public/polls/${encodeURIComponent(slug)}/vote`,
      { option_id: optionId }
    );
    return res.data;
  },
  getResults: async (pollId: string): Promise<PollResultsPayload> => {
    const res = await api.get<PollResultsPayload>(`/polls/${encodeURIComponent(pollId)}/results`);
    return res.data;
  },
  getHealth: async (): Promise<HealthResponse> => {
    const res = await api.get<HealthResponse>('/health');
    return res.data;
  },
};
