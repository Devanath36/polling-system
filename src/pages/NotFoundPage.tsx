import { Link } from 'react-router-dom';
import { MarketingLayout } from '../layouts/MarketingLayout';

export function NotFoundPage() {
  return (
    <MarketingLayout>
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="font-mono text-sm font-semibold text-indigo-700">404</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
          Page not found
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          The poll or page you requested does not exist or may have been deleted by its creator.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 transition-colors"
          >
            Go to Home
          </Link>
          <Link
            to="/dashboard"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Open Dashboard
          </Link>
        </div>
      </div>
    </MarketingLayout>
  );
}
