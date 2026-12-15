export function QuorumLogo({
  size = 'md',
  showWordmark = true,
}: {
  size?: 'sm' | 'md';
  showWordmark?: boolean;
}) {
  const boxClass = size === 'sm' ? 'h-7 w-7 rounded-md' : 'h-8 w-8 rounded-lg';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`inline-flex ${boxClass} items-center justify-center bg-indigo-700 text-white shadow-xs`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
          <rect x="3" y="10" width="3.2" height="6.5" rx="1" fill="currentColor" fillOpacity="0.65" />
          <rect x="8.4" y="4.5" width="3.2" height="12" rx="1" fill="currentColor" />
          <rect x="13.8" y="7.5" width="3.2" height="9" rx="1" fill="currentColor" fillOpacity="0.85" />
        </svg>
      </span>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900">
          Quorum
        </span>
      )}
    </span>
  );
}
