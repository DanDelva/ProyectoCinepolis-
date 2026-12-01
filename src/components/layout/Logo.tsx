import { cn } from '../../lib/format';

/** Logotipo tipográfico (no se reproduce el archivo original de la marca). */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-extrabold tracking-tight', className)}>
      <svg width="28" height="28" viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
        <rect width="64" height="64" rx="16" fill="#2f6bff" />
        <path d="M44 22a14 14 0 1 0 0 20" fill="none" stroke="white" strokeWidth="7" strokeLinecap="round" />
      </svg>
      <span className="text-[1.3rem] leading-none">cinépolis</span>
    </span>
  );
}
