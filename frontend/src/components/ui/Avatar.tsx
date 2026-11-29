import { useState } from 'react';

const PALETTE = [
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-emerald-100 text-emerald-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
  'bg-teal-100 text-teal-700',
  'bg-orange-100 text-orange-700',
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Photo avatar when `src` is given (and loads); otherwise initials with a stable colour per name. */
export function Avatar({
  name,
  src,
  size = 'md',
  square = false,
}: {
  name: string;
  src?: string | null;
  size?: 'sm' | 'md';
  square?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const dims = size === 'sm' ? 'h-7 w-7 text-[10px]' : 'h-9 w-9 text-xs';
  const shape = square ? 'rounded-lg' : 'rounded-full';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className={`shrink-0 bg-slate-100 object-cover ${shape} ${dims}`}
      />
    );
  }

  const initials = name
    .replace(/^Dr\.\s*/, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center font-bold ${shape} ${dims} ${PALETTE[hash(name) % PALETTE.length]}`}
    >
      {initials}
    </span>
  );
}
