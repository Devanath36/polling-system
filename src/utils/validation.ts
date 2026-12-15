export interface PollValidationResult {
  valid: boolean;
  question: string;
  options: string[];
  error: string | null;
}

export function validatePollInput(questionRaw: string, optionsRaw: string[]): PollValidationResult {
  const question = questionRaw.trim();
  if (question.length < 3 || question.length > 300) {
    return {
      valid: false,
      question,
      options: [],
      error: 'Poll question must be between 3 and 300 characters.',
    };
  }

  const cleaned: string[] = [];
  const seen = new Set<string>();

  for (const raw of optionsRaw) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (trimmed.length > 150) {
      return {
        valid: false,
        question,
        options: cleaned,
        error: 'Each option must be 150 characters or fewer.',
      };
    }
    const lower = trimmed.toLowerCase();
    if (seen.has(lower)) {
      return {
        valid: false,
        question,
        options: cleaned,
        error: 'Answer options must be unique.',
      };
    }
    seen.add(lower);
    cleaned.push(trimmed);
  }

  if (cleaned.length < 2 || cleaned.length > 10) {
    return {
      valid: false,
      question,
      options: cleaned,
      error: 'Please provide between 2 and 10 unique answer options.',
    };
  }

  return {
    valid: true,
    question,
    options: cleaned,
    error: null,
  };
}

export function validateSignupInput(nameRaw: string, emailRaw: string, password: string): string | null {
  const name = nameRaw.trim();
  const email = emailRaw.trim();
  if (name.length < 2 || name.length > 80) {
    return 'Full name must be between 2 and 80 characters.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Please enter a valid email address.';
  }
  if (password.length < 8 || password.length > 72) {
    return 'Password must be between 8 and 72 characters.';
  }
  return null;
}

const VOTED_POLLS_KEY = 'quorum_voted_polls';

export function getRecordedVoteForPoll(pollId: string): string | null {
  if (typeof window === 'undefined' || !pollId) return null;
  try {
    const raw = window.localStorage.getItem(VOTED_POLLS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string>;
    const val = parsed?.[pollId];
    return typeof val === 'string' && val.length > 0 ? val : null;
  } catch {
    return null;
  }
}

export function saveRecordedVoteForPoll(pollId: string, optionId: string): void {
  if (typeof window === 'undefined' || !pollId || !optionId) return;
  try {
    const raw = window.localStorage.getItem(VOTED_POLLS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    parsed[pollId] = optionId;
    window.localStorage.setItem(VOTED_POLLS_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
