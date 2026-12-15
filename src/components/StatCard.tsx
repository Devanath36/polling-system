import type { LucideIcon } from 'lucide-react';
import { NumberTicker } from './NumberTicker';

interface StatCardProps {
  label: string;
  value: number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: 'default' | 'accent' | 'success' | 'muted';
  loading?: boolean;
}

const VALUE_TONES = {
  default: 'text-slate-900',
  accent: 'text-indigo-700',
  success: 'text-emerald-700',
  muted: 'text-slate-700',
} as const;

const ICON_TONES = {
  default: 'border-slate-200 bg-slate-50 text-slate-700',
  accent: 'border-indigo-100 bg-indigo-50/70 text-indigo-700',
  success: 'border-emerald-100 bg-emerald-50/70 text-emerald-700',
  muted: 'border-slate-200 bg-slate-50 text-slate-600',
} as const;

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'default',
  loading = false,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${ICON_TONES[tone]}`}
          aria-hidden="true"
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>

      {loading ? (
        <div className="mt-3 space-y-2">
          <div className="h-7 w-16 animate-pulse rounded bg-slate-200" />
          <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
        </div>
      ) : (
        <>
          <p
            className={`mt-3 font-mono text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums ${VALUE_TONES[tone]}`}
          >
            <NumberTicker value={value} />
          </p>
          {sublabel && <p className="mt-1.5 text-xs text-slate-500">{sublabel}</p>}
        </>
      )}
    </div>
  );
}
