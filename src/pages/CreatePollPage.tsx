import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PollForm } from '../components/PollForm';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { extractErrorMessage, pollsApi } from '../services/api';

export function CreatePollPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (values: { question: string; options: string[] }) => {
    setError(null);
    setSubmitting(true);
    try {
      const created = await pollsApi.create(values.question, values.options);
      navigate(`/polls/${created.id}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create poll'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout breadcrumb="Dashboard / Create Poll">
      <div className="mx-auto max-w-2xl">
        <div className="mb-5">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
        </div>

        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Create a Live Poll
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure your question and options. A shareable public voting link is generated
            immediately upon saving.
          </p>
        </div>

        <PollForm
          submitLabel="Create Poll"
          submitting={submitting}
          error={error}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/dashboard')}
        />
      </div>
    </DashboardLayout>
  );
}
