import { useNavigate } from 'react-router-dom';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../services/api';
import { suggestAlternatives, type ShowtimeAvailability } from '../../domain/availability';
import { getCinema } from '../../data/cinemas';
import { FORMATS, LANGUAGES } from '../../data/glossary';
import { chipDate, time12 } from '../../lib/dates';
import { useCheckout } from '../../store/checkout';
import type { Showtime } from '../../domain/types';
import { Skeleton } from '../ui/Misc';
import { Icon } from '../ui/Icon';
import { toast } from '../../store/toasts';

/**
 * Corrige la Observación 1 y la heurística 9: explica qué pasó, por qué, y ofrece
 * otros horarios (primero el mismo día y cine) conservando boletos y alimentos.
 */
export function ShowtimeUnavailable({ showtime, reason, nowMs, onClose }: { showtime: Showtime; reason: Extract<ShowtimeAvailability, { ok: false }>; nowMs: number; onClose: () => void }) {
  const nav = useNavigate();
  const setShowtime = useCheckout((s) => s.setShowtime);
  const alts = useAsync(async () => {
    const all = await api.listShowtimes({ movieId: showtime.movieId });
    return suggestAlternatives(showtime, all, nowMs, 5);
  }, [showtime.id]);

  const choose = (s: Showtime) => {
    setShowtime(s);
    onClose();
    toast({ tone: 'success', title: `Cambiamos tu función a las ${time12(new Date(s.startsAt))}`, body: 'Conservamos tus boletos y alimentos. Elige tus asientos en la nueva sala.' });
    nav('/comprar/asientos');
  };

  return (
    <Dialog open onClose={onClose} dismissible={false} title={reason.title}
      description={`${reason.message} Tu función de las ${time12(new Date(showtime.startsAt))} ya no se puede comprar, pero conservamos tus boletos y alimentos.`}
      footer={<div className="flex flex-col gap-2 sm:flex-row"><Button variant="secondary" block onClick={() => { onClose(); nav('/comprar/funcion'); }}>Ver todos los horarios</Button><Button variant="ghost" block onClick={() => { onClose(); nav('/'); }}>Volver al inicio</Button></div>}>
      <h3 className="mb-2 text-sm font-bold">Horarios disponibles sugeridos</h3>
      {alts.loading ? <div className="space-y-2"><Skeleton className="h-14" /><Skeleton className="h-14" /></div> :
        alts.error ? <p className="text-sm text-muted">No pudimos cargar alternativas. <button type="button" className="font-semibold text-brand-300 underline" onClick={alts.retry}>Reintentar</button></p> :
        alts.data && alts.data.length > 0 ? (
          <ul className="space-y-2">
            {alts.data.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => choose(s)} className="flex w-full items-center gap-3 rounded-2xl border border-line-strong bg-ink-850 p-3 text-left hover:border-brand-400">
                  <span className="text-lg font-bold tabular-nums">{time12(new Date(s.startsAt))}</span>
                  <span className="min-w-0 flex-1 text-xs text-muted">
                    <span className="block font-semibold text-fg">{chipDate(new Date(s.startsAt), new Date(nowMs))} · {getCinema(s.cinemaId)?.name}{s.cinemaId === showtime.cinemaId ? ' (mismo cine)' : ''}</span>
                    {FORMATS[s.format].label} · {LANGUAGES[s.language].label} · Sala {s.room}
                  </span>
                  <Icon name="chevron-right" className="text-subtle" />
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">No encontramos otros horarios para esta película en los próximos días.</p>}
    </Dialog>
  );
}
