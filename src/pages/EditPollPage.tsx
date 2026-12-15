import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PollForm } from '../components/PollForm';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { extractErrorMessage, pollsApi } from '../services/api';
import type { Poll, PollStatus } from '../types/polling';

export function EditPollPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [poll, setPoll] = useState<Poll | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    pollsApi
      .get(id)
      .then((data) => {
        if (!active) return;
        setPoll(data);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(extractErrorMessage(err, 'Failed to load poll'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (values: {
    question: string;
    options: string[];
    status?: PollStatus;
  }) => {
    if (!id) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      await pollsApi.update(id, values.question, values.options, values.status);
      navigate(`/polls/${id}`);
    } catch (err) {
      setSubmitError(extractErrorMessage(err, 'Failed to update poll'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout breadcrumb="Dashboard / Edit Poll">
      <div className="mx-auto max-w-2xl">
        <div className="mb-5">
          <Link
            to={id ? `/polls/${id}` : '/dashboard'}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{id ? 'Back to Poll Details' : 'Back to Dashboard'}</span>
          </Link>
        </div>

        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Edit Poll
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Update the poll question, answer choices, or voting status. Live viewers receive updates
            automatically.
          </p>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
            <div className="h-5 w-1/3 animate-pulse rounded bg-slate-200" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
          </div>
        ) : loadError || !poll ? (
          <div className="rounded-xl border border-red-200 bg-white p-6 text-sm text-red-700">
            {loadError || 'Poll not found'}
          </div>
        ) : (
          <PollForm
            initialQuestion={poll.question}
            initialOptions={poll.options.map((o) => o.text)}
            initialStatus={poll.status}
            showStatusToggle
            submitLabel="Save Changes"
            submitting={submitting}
            error={submitError}
            onSubmit={handleSubmit}
            onCancel={() => navigate(`/polls/${poll.id}`)}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
