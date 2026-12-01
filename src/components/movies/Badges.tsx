import type { Format, Language, Rating, RoomType } from '../../domain/types';
import { FORMATS, LANGUAGES, RATINGS, ROOM_TYPES } from '../../data/glossary';
import { cn } from '../../lib/format';

/** Clasificación con color y explicación en texto (no sólo color). */
export function RatingBadge({ rating, withLabel, className }: { rating: Rating; withLabel?: boolean; className?: string }) {
  const r = RATINGS[rating];
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)} title={`Clasificación ${r.label}: ${r.short}`}>
      <span
        className="inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-[0.7rem] font-extrabold text-ink-950"
        style={{ backgroundColor: r.color }}
        aria-label={`Clasificación ${r.label}: ${r.short}`}
      >
        {rating === 'PENDIENTE' ? '—' : r.label}
      </span>
      {withLabel && <span className="text-xs text-muted">{r.short}</span>}
    </span>
  );
}

export function FormatTag({ format, className }: { format: Format; className?: string }) {
  return (
    <span title={FORMATS[format].description} className={cn('inline-flex items-center rounded-md border border-line-strong px-1.5 py-0.5 text-[0.7rem] font-bold tracking-wide text-muted', className)}>
      {FORMATS[format].label}
    </span>
  );
}

export function LanguageLabel({ lang }: { lang: Language }) {
  return <span title={LANGUAGES[lang].description}>{LANGUAGES[lang].label}</span>;
}

export function RoomLabel({ room }: { room: RoomType }) {
  return <span title={ROOM_TYPES[room].description}>{ROOM_TYPES[room].label}</span>;
}
