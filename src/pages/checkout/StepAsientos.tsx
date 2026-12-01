import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrder } from '../../hooks/useOrder';
import { useAsync } from '../../hooks/useAsync';
import { api, ApiError } from '../../services/api';
import { bestContiguous } from '../../services/seats';
import { SeatLegend, SeatMap } from '../../components/checkout/SeatMap';
import { SeatView } from '../../components/checkout/SeatView';
import { haptic } from '../../lib/haptics';
import { HoldTimer } from '../../components/checkout/CartSummary';
import { useFlowAction } from '../../components/checkout/FlowAction';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { ErrorState, Notice, Skeleton } from '../../components/ui/Misc';
import { Icon } from '../../components/ui/Icon';
import { plural } from '../../lib/format';
import { nowMs } from '../../lib/clock';
import { toast } from '../../store/toasts';
import type { Seat } from '../../domain/types';

/** Paso 4. Mapa interactivo con validación de disponibilidad al confirmar. */
export default function StepAsientos() {
  const nav = useNavigate();
  const { checkout: c, totals } = useOrder();
  const st = c.showtime!;
  const need = totals.ticketCount;
  const map = useAsync(() => api.getSeatMap(st.id), [st.id]);
  const [flash, setFlash] = useState<string[]>([]);
  const [conflict, setConflict] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [full, setFull] = useState(false);
  const [wheel, setWheel] = useState<Seat | null>(null);

  // Si un asiento guardado ya no está disponible al cargar el mapa, se explica y se quita.
  useEffect(() => {
    if (!map.data) return;
    const own = new Set(c.hold && c.hold.expiresAt > nowMs() ? c.hold.seats : []);
    const gone = c.seats.filter((id) => !own.has(id) && map.data!.seats.find((s) => s.id === id)?.state !== 'available');
    if (gone.length) {
      c.setSeats(c.seats.filter((id) => !gone.includes(id)));
      setConflict(gone);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map.data]);

  const holdValid = !!c.hold && c.hold.expiresAt > nowMs() && c.seats.length === need && c.seats.every((s) => c.hold!.seats.includes(s));
  const missing = need - c.seats.length;

  const toggle = (s: Seat) => {
    setFull(false);
    if (c.seats.includes(s.id)) { c.toggleSeat(s.id); haptic(6); return; }
    if (c.seats.length >= need && need > 1) { setFull(true); haptic([20, 40, 20]); return; }
    if (s.kind === 'wheelchair') { setWheel(s); return; }
    c.toggleSeat(s.id);
    haptic(10);
  };

  const pickBest = () => {
    if (!map.data) return;
    const ids = bestContiguous(map.data, need);
    if (!ids) { toast({ tone: 'warning', title: `No hay ${need} asientos juntos disponibles`, body: 'Elige tus asientos manualmente; pueden quedar separados.' }); return; }
    c.setSeats(ids);
    setFull(false);
    toast({ tone: 'success', title: `Elegimos ${need === 1 ? 'el mejor asiento' : `${need} asientos juntos`}: ${ids.join(', ')}`, body: 'Puedes cambiarlos tocando el mapa.' });
  };

  const confirm = async () => {
    if (holdValid) { nav('/comprar/alimentos'); return; }
    setBusy(true); setError(null); setConflict(null);
    try {
      const r = await api.holdSeats(st.id, c.seats);
      if (r.ok) {
        c.setHold({ expiresAt: r.expiresAt, seats: [...c.seats] });
        haptic([12, 30, 12]);
        nav('/comprar/alimentos');
      } else {
        c.setSeats(c.seats.filter((s) => !r.taken.includes(s)));
        setConflict(r.taken);
        setFlash(r.taken);
        map.retry();
      }
    } catch (e) {
      const err = e as ApiError;
      if (err.code === 'unavailable') { map.retry(); setError(`${err.message}. Elige otro horario.`); }
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  useFlowAction({
    label: busy ? 'Apartando asientos…' : holdValid ? 'Continuar a alimentos' : 'Confirmar asientos',
    disabled: missing !== 0 || !map.data,
    loading: busy,
    hint: missing > 0 ? `Falta ${plural(missing, 'asiento')} por elegir.` : missing < 0 ? `Elegiste más asientos que boletos.` : null,
    onClick: confirm,
  });

  return (
    <section aria-labelledby="h-as" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="h-as" className="text-2xl font-extrabold tracking-tight">Elige {need === 1 ? 'tu asiento' : `tus ${need} asientos`}</h1>
          <p className="mt-1 text-sm text-muted" aria-live="polite">
            {missing > 0 ? <>Llevas {c.seats.length} de {need}. <strong className="text-warn-400">Falta {plural(missing, 'asiento')}.</strong></> : <span className="text-ok-400">¡Listo! Elegiste {plural(need, 'asiento')}.</span>}
          </p>
        </div>
        <Button variant="secondary" size="sm" icon="sparkles" onClick={pickBest} disabled={!map.data}>{need > 1 ? 'Mejores asientos juntos' : 'Mejor asiento disponible'}</Button>
      </div>

      {conflict && conflict.length > 0 && (
        <Notice tone="warn" title={`${conflict.length === 1 ? `El asiento ${conflict[0]} ya no está disponible` : `Los asientos ${conflict.join(', ')} ya no están disponibles`}`}>
          Otra persona {conflict.length === 1 ? 'lo apartó' : 'los apartó'} hace un momento. Elige {conflict.length === 1 ? 'otro asiento' : 'otros asientos'}; tus demás selecciones se conservan.
        </Notice>
      )}
      {error && <Notice tone="bad" title="No pudimos apartar tus asientos" action={<Button size="sm" icon="refresh" onClick={confirm}>Reintentar</Button>}>{error} Tu selección se conserva.</Notice>}
      {full && <Notice tone="info">Ya elegiste tus {need} asientos. Toca uno seleccionado para quitarlo o <button type="button" className="font-semibold text-brand-300 underline" onClick={() => nav('/comprar/boletos')}>agrega otro boleto</button>.</Notice>}

      <div className="surface p-3 sm:p-5">
        {map.error ? <ErrorState title="No pudimos cargar el mapa de la sala" message={map.error.message} onRetry={map.retry} /> :
          !map.data ? <div className="space-y-2 py-6">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="mx-auto h-6 w-full max-w-xl" />)}</div> : (
            <>
              <SeatMap map={map.data} selected={c.seats} onToggle={toggle} room={st.room} flash={flash} />
              <div className="mt-4 border-t border-line pt-4"><SeatLegend hasWheelchair={map.data.seats.some((s) => s.kind === 'wheelchair')} /></div>
            </>
          )}
      </div>

      {map.data && c.seats.length > 0 && <SeatView map={map.data} seatId={c.seats[c.seats.length - 1]} />}

      {c.seats.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Asientos seleccionados">
          <span className="text-sm text-muted">Tu selección:</span>
          {c.seats.map((s) => (
            <button key={s} type="button" onClick={() => c.removeSeat(s)} className="flex items-center gap-1 rounded-lg bg-brand-500/15 px-2.5 py-1.5 text-sm font-bold text-brand-300 hover:bg-brand-500/25" aria-label={`Quitar asiento ${s}`}>
              {s} <Icon name="x" size={14} />
            </button>
          ))}
          {c.seats.length > 1 && <button type="button" onClick={() => c.setSeats([])} className="text-xs font-semibold text-subtle hover:text-white">Quitar todos</button>}
        </div>
      )}
      {c.hold && holdValid && <HoldTimer expiresAt={c.hold.expiresAt} />}

      <Dialog open={!!wheel} onClose={() => setWheel(null)} title="Espacio para silla de ruedas" size="sm"
        description="Este lugar no tiene butaca: está reservado para personas usuarias de silla de ruedas. A un lado hay un asiento para acompañante."
        footer={<div className="flex flex-col gap-2 sm:flex-row-reverse"><Button block onClick={() => { if (wheel) c.toggleSeat(wheel.id); setWheel(null); }}>Sí, lo necesito</Button><Button block variant="secondary" onClick={() => setWheel(null)}>Elegir otro asiento</Button></div>}>
        <p className="text-sm text-muted">Si llegas sin silla de ruedas, el personal del cine te ayudará a reubicarte según disponibilidad.</p>
      </Dialog>
    </section>
  );
}
