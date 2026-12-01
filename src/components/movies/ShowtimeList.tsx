import { useState } from 'react';
import type { Showtime } from '../../domain/types';
import { showtimeAvailability } from '../../domain/availability';
import { startsIn, time12 } from '../../lib/dates';
import { cn, plural } from '../../lib/format';
import { FORMATS, LANGUAGES, ROOM_TYPES } from '../../data/glossary';
import { Icon } from '../ui/Icon';

function groupKey(s: Showtime) {
  return `${s.format}|${s.language}|${s.roomType}`;
}

/**
 * Lista de funciones agrupadas por formato, idioma y sala.
 * Corrige la Observación 1: las funciones que ya comenzaron no se pueden elegir
 * (se ocultan por defecto y se explican), y las agotadas/canceladas dicen por qué.
 */
export function ShowtimeList({ showtimes, nowMs, onPick, selectedId, compact }: {
  showtimes: Showtime[];
  nowMs: number;
  onPick: (s: Showtime) => void;
  selectedId?: string | null;
  compact?: boolean;
}) {
  const [showPast, setShowPast] = useState(false);
  const started = showtimes.filter((s) => { const a = showtimeAvailability(s, nowMs); return !a.ok && a.code === 'started'; });
  const visible = showPast ? showtimes : showtimes.filter((s) => !started.includes(s));
  const groups = new Map<string, Showtime[]>();
  for (const s of visible) groups.set(groupKey(s), [...(groups.get(groupKey(s)) ?? []), s]);

  return (
    <div className="space-y-4">
      {[...groups.entries()].map(([key, list]) => {
        const [format, language, room] = key.split('|') as [Showtime['format'], Showtime['language'], Showtime['roomType']];
        return (
          <div key={key}>
            <p className="mb-2 flex flex-wrap items-center gap-x-2 text-sm">
              <span className="font-bold text-fg" title={FORMATS[format].description}>{FORMATS[format].label}</span>
              <span className="text-subtle" aria-hidden="true">·</span>
              <span className="text-muted" title={LANGUAGES[language].description}>{LANGUAGES[language].label}</span>
              {room !== 'TRADICIONAL' && (<><span className="text-subtle" aria-hidden="true">·</span><span className="font-semibold text-gold-400" title={ROOM_TYPES[room].description}>Sala {ROOM_TYPES[room].label}</span></>)}
            </p>
            <ul className={cn('grid gap-2', compact ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5')}>
              {list.map((s) => {
                const a = showtimeAvailability(s, nowMs);
                const selected = s.id === selectedId;
                if (!a.ok) {
                  return (
                    <li key={s.id}>
                      <div className="flex h-full flex-col rounded-2xl border border-dashed border-line px-3 py-2.5 text-subtle" aria-label={`${time12(new Date(s.startsAt))}: ${a.title}. ${a.message}`}>
                        <span className="text-base font-bold line-through decoration-1">{time12(new Date(s.startsAt))}</span>
                        <span className={cn('text-[0.7rem] font-semibold', a.code === 'cancelled' ? 'text-bad-400' : 'text-subtle')}>
                          {a.code === 'started' ? 'Ya comenzó' : a.code === 'soldout' ? 'Agotada' : 'Cancelada'}
                        </span>
                        {a.code === 'cancelled' && <span className="mt-0.5 text-[0.68rem] leading-tight">{a.message}</span>}
                      </div>
                    </li>
                  );
                }
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => onPick(s)}
                      aria-pressed={selected}
                      aria-label={`${time12(new Date(s.startsAt))}, ${FORMATS[s.format].label}, ${LANGUAGES[s.language].label}, sala ${s.room}${a.lowSeats ? ', quedan pocos lugares' : ''}${a.startingSoon ? `, empieza ${startsIn(a.msUntilStart)}` : ''}`}
                      className={cn(
                        'flex h-full w-full flex-col items-start rounded-2xl border px-3 py-2.5 text-left transition-all active:scale-[0.97]',
                        selected ? 'border-brand-400 bg-brand-500 text-white shadow-[0_8px_24px_-12px_var(--color-brand-500)]' : 'border-line-strong bg-ink-850 hover:border-brand-400 hover:bg-ink-800',
                      )}
                    >
                      <span className="text-base font-bold tabular-nums">{time12(new Date(s.startsAt))}</span>
                      <span className={cn('text-[0.7rem] font-semibold', selected ? 'text-white/85' : a.startingSoon ? 'text-warn-400' : a.lowSeats ? 'text-warn-400' : 'text-subtle')}>
                        {a.startingSoon ? `Empieza ${startsIn(a.msUntilStart)}` : a.lowSeats ? `Quedan ${s.seatsAvailable} lugares` : `Sala ${s.room}`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      {started.length > 0 && (
        <button type="button" onClick={() => setShowPast((v) => !v)} className="flex items-center gap-1.5 text-xs font-semibold text-subtle hover:text-muted" aria-expanded={showPast}>
          <Icon name="clock" size={14} />
          {showPast ? 'Ocultar funciones que ya comenzaron' : `${plural(started.length, 'función', 'funciones')} de hoy ya ${started.length === 1 ? 'comenzó' : 'comenzaron'} y no ${started.length === 1 ? 'está disponible' : 'están disponibles'} para compra · Ver`}
        </button>
      )}
    </div>
  );
}
