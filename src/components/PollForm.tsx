import { Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { PollStatus } from '../types/polling';
import { validatePollInput } from '../utils/validation';

interface PollFormProps {
  initialQuestion?: string;
  initialOptions?: string[];
  initialStatus?: PollStatus;
  showStatusToggle?: boolean;
  submitLabel: string;
  submitting: boolean;
  error: string | null;
  onSubmit: (values: { question: string; options: string[]; status?: PollStatus }) => Promise<void>;
  onCancel: () => void;
}

export function PollForm({
  initialQuestion = '',
  initialOptions = ['', ''],
  initialStatus = 'active',
  showStatusToggle = false,
  submitLabel,
  submitting,
  error,
  onSubmit,
  onCancel,
}: PollFormProps) {
  const [question, setQuestion] = useState(initialQuestion);
  const [options, setOptions] = useState<string[]>(
    initialOptions.length >= 2 ? initialOptions : ['', '']
  );
  const [status, setStatus] = useState<PollStatus>(initialStatus);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => prev.map((item, idx) => (idx === index ? value : item)));
    if (localError) setLocalError(null);
  };

  const handleAddOption = () => {
    if (options.length >= 10) return;
    setOptions((prev) => [...prev, '']);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, idx) => idx !== index));
    if (localError) setLocalError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const validation = validatePollInput(question, options);
    if (!validation.valid) {
      setLocalError(validation.error);
      return;
    }

    await onSubmit({
      question: validation.question,
      options: validation.options,
      status: showStatusToggle ? status : undefined,
    });
  };

  const activeError = localError || error;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
      {activeError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {activeError}
        </div>
      )}

      <div>
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="poll-question" className="block text-sm font-medium text-slate-900">
            Poll Question
          </label>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {question.trim().length} / 300
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Ask a clear, single-choice question for your audience (3–300 characters).
        </p>
        <input
          id="poll-question"
          type="text"
          value={question}
          onChange={(e) => {
            setQuestion(e.target.value);
            if (localError) setLocalError(null);
          }}
          maxLength={300}
          placeholder="e.g., Which backend stack should we adopt for Q3 microservices?"
          className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/15"
          required
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="block text-sm font-medium text-slate-900">Answer Options</span>
            <p className="mt-0.5 text-xs text-slate-500">
              Add between 2 and 10 unique choices.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {options.length} / 10
          </span>
        </div>

        <div className="mt-3 space-y-3">
          {options.map((opt, index) => (
            <div key={index} className="flex items-center gap-2.5">
              <span className="w-6 shrink-0 font-mono text-xs tabular-nums text-slate-400">
                {String(index + 1).padStart(2, '0')}
              </span>
              <input
                type="text"
                value={opt}
                onChange={(e) => handleOptionChange(index, e.target.value)}
                maxLength={150}
                placeholder={`Option ${index + 1}`}
                aria-label={`Option ${index + 1}`}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700/15"
              />
              <button
                type="button"
                onClick={() => handleRemoveOption(index)}
                disabled={options.length <= 2}
                aria-label={`Remove option ${index + 1}`}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {options.length < 10 && (
          <button
            type="button"
            onClick={handleAddOption}
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Option</span>
          </button>
        )}
      </div>

      {showStatusToggle && (
        <div className="border-t border-slate-100 pt-5">
          <span className="block text-sm font-medium text-slate-900">Voting Status</span>
          <div className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setStatus('active')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                status === 'active'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active (Accepting Votes)
            </button>
            <button
              type="button"
              onClick={() => setStatus('closed')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                status === 'closed'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Closed
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-700 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-800 disabled:opacity-60 transition-colors"
        >
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
