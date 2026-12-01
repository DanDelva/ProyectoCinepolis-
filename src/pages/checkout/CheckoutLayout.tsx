import { useEffect, useMemo, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useCheckout } from '../../store/checkout';
import { useNow } from '../../hooks/useNow';
import { FlowActionProvider, useFlowActionState } from '../../components/checkout/FlowAction';
import { Progress } from '../../components/checkout/Progress';
import { CartSummary } from '../../components/checkout/CartSummary';
import { ShowtimeUnavailable } from '../../components/checkout/ShowtimeUnavailable';
import { STEPS, firstIncomplete, missingMessage, stepIndex, type StepId } from '../../components/checkout/flow';
import { showtimeAvailability } from '../../domain/availability';
import { Button, IconButton } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Icon } from '../../components/ui/Icon';
import { Notice } from '../../components/ui/Misc';
import { getMovie } from '../../data/movies';
import { getCinema } from '../../data/cinemas';
import { api, ApiError } from '../../services/api';
import { money } from '../../lib/format';
import { useOrder } from '../../hooks/useOrder';
import { time12 } from '../../lib/dates';
import { usePreferences } from '../../store/preferences';
import { toast } from '../../store/toasts';
import type { Showtime } from '../../domain/types';

function currentStep(pathname: string): StepId {
  const seg = pathname.split('/')[2] as StepId;
  return STEPS.some((s) => s.id === seg) ? seg : 'pelicula';
}

/** Botón principal del paso + qué falta. Se usa en el carrito (escritorio) y en la barra inferior (móvil). */
function PrimaryAction({ block = true }: { block?: boolean }) {
  const { meta, handler, secondary } = useFlowActionState();
  if (!meta) return null;
  return (
    <div className="space-y-2">
      {meta.hint && <p className="text-center text-xs font-semibold text-warn-400" role="status">{meta.hint}</p>}
      <Button size="lg" block={block} disabled={meta.disabled} loading={meta.loading} onClick={() => handler.current?.()} iconRight={meta.loading ? undefined : 'arrow-right'}>
        {meta.label}
      </Button>
      {meta.secondaryLabel && <Button variant="ghost" block onClick={() => secondary.current?.()}>{meta.secondaryLabel}</Button>}
    </div>
  );
}

function MobileBar({ step }: { step: StepId }) {
  const { totals } = useOrder();
  const [open, setOpen] = useState(false);
  const { meta, handler } = useFlowActionState();
  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink-950/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        {meta?.hint && <p className="mb-2 text-center text-xs font-semibold text-warn-400" role="status">{meta.hint}</p>}
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setOpen(true)} className="flex shrink-0 flex-col items-start rounded-xl px-1 text-left" aria-label={`Ver resumen del pedido. Total ${money(totals.total)}`}>
            <span className="flex items-center gap-1 text-[0.7rem] font-semibold text-subtle">Total <Icon name="chevron-up" size={14} /></span>
            <span className="text-base font-extrabold tabular-nums xs:text-lg">{money(totals.total)}</span>
          </button>
          {meta && (
            <Button size="lg" className="min-w-0 flex-1 !px-3" disabled={meta.disabled} loading={meta.loading} onClick={() => handler.current?.()} aria-label={meta.label}>
              <span className="min-w-0 truncate">{meta.label}</span>
            </Button>
          )}
        </div>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Resumen de tu compra" footer={<Button block variant="secondary" onClick={() => setOpen(false)}>Seguir con mi compra</Button>}>
        <CartSummary step={step} />
      </Dialog>
    </>
  );
}

function Inner() {
  const loc = useLocation();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const c = useCheckout();
  const nowMs = useNow(5_000);
  const step = currentStep(loc.pathname);
  const reachable = firstIncomplete(c, nowMs);
  const [replace, setReplace] = useState<{ kind: 'movie'; movieId: string } | { kind: 'showtime'; showtime: Showtime } | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);
  const setCinema = usePreferences((s) => s.setCinema);

  // --- Entrada con película o función preseleccionada ---
  const pMovie = sp.get('pelicula');
  const pShow = sp.get('funcion');
  useEffect(() => {
    if (pMovie) {
      const clean = () => setSp({}, { replace: true });
      if (!getMovie(pMovie)) { clean(); return; }
      if (c.showtime && c.showtime.movieId !== pMovie && c.seats.length > 0) setReplace({ kind: 'movie', movieId: pMovie });
      else c.setMovie(pMovie);
      clean();
    }
    if (pShow) {
      // El parámetro se conserva hasta resolver la función: así la guarda no redirige antes de tiempo.
      api.getShowtime(pShow).then((s) => {
        const av = showtimeAvailability(s, nowMs);
        if (!av.ok) {
          c.setMovie(s.movieId);
          setEntryError(`${av.title}: ${av.message} Elige otro horario.`);
          setSp({}, { replace: true });
          nav('/comprar/funcion', { replace: true });
          return;
        }
        if (c.showtime && c.showtime.id !== s.id && c.showtime.movieId !== s.movieId && c.seats.length > 0) setReplace({ kind: 'showtime', showtime: s });
        else { c.setMovie(s.movieId); c.setShowtime(s); setCinema(s.cinemaId); }
        setSp({}, { replace: true });
      }).catch((e: ApiError) => { setEntryError(e.message); setSp({}, { replace: true }); });

    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pMovie, pShow]);

  // --- Revalidación continua de la función (Observación 1) ---
  const availability = c.showtime ? showtimeAvailability(c.showtime, nowMs) : null;
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  const showUnavailable = !!c.showtime && availability && !availability.ok && step !== 'funcion' && step !== 'pelicula' && dismissedFor !== c.showtime.id;

  // --- Expiración del apartado ---
  const holdExpired = !!c.hold && c.hold.expiresAt <= nowMs && c.seats.length > 0 && ['alimentos', 'revision', 'pago'].includes(step);

  const guardTo = useMemo<StepId | null>(() => {
    if (pMovie || pShow) return null;
    if (holdExpired) return null;
    if (stepIndex(step) > stepIndex(reachable) && !(step === 'pago' && reachable === 'revision')) return reachable;
    return null;
  }, [step, reachable, pMovie, pShow, holdExpired]);

  useEffect(() => {
    if (guardTo && step !== guardTo) {
      const msg = missingMessage(guardTo);
      if (msg) c.setNotice(c.notice ?? msg);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guardTo]);

  if (loc.pathname === '/comprar' || loc.pathname === '/comprar/') return <Navigate to={`/comprar/${reachable === 'revision' ? 'revision' : reachable}`} replace />;
  if (guardTo) return <Navigate to={`/comprar/${guardTo}`} replace />;

  const movie = getMovie(c.movieId ?? undefined);
  const ci = stepIndex(step);
  const back = () => (ci > 0 ? nav(`/comprar/${STEPS[ci - 1].id}`) : nav(-1));

  return (
    <div className="pb-40 lg:pb-12">
      <div className="sticky top-[var(--header-h)] z-30 border-b border-line bg-ink-950/95 backdrop-blur">
        <div className="container-page flex items-center gap-3 py-3">
          <IconButton icon="arrow-left" label={ci > 0 ? `Regresar a ${STEPS[ci - 1].label}` : 'Regresar'} onClick={back} className="-ml-2" />
          <div className="min-w-0 flex-1"><Progress current={step} reachable={reachable} /></div>
          <Button variant="ghost" size="sm" onClick={() => setExitOpen(true)}>Salir</Button>
        </div>
      </div>

      <div className="container-page mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div key={step} className="min-w-0 animate-fade-up">
          {entryError && <Notice tone="warn" className="mb-4" title="No pudimos usar ese horario" action={<Button size="sm" variant="secondary" onClick={() => setEntryError(null)}>Entendido</Button>}>{entryError}</Notice>}
          {c.notice && (
            <Notice tone="info" className="mb-4" action={<Button size="sm" variant="secondary" onClick={() => c.setNotice(null)}>Entendido</Button>}>{c.notice}</Notice>
          )}
          {pMovie || pShow ? (
            <div className="space-y-3" aria-busy="true" aria-label="Preparando tu compra"><div className="skeleton h-20" /><div className="skeleton h-40" /></div>
          ) : <Outlet />}
        </div>
        <aside className="hidden lg:block" aria-label="Resumen de tu compra">
          <div className="surface sticky top-[calc(var(--header-h)+5rem)] max-h-[calc(100dvh-10rem-var(--sat))] overflow-y-auto p-5">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold"><Icon name="cart" size={18} className="text-brand-300" /> Tu compra</h2>
            <CartSummary step={step} />
            <div className="mt-5"><PrimaryAction /></div>
          </div>
        </aside>
      </div>
      <MobileBar step={step} />

      {showUnavailable && availability && !availability.ok && (
        <ShowtimeUnavailable showtime={c.showtime!} reason={availability} nowMs={nowMs} onClose={() => setDismissedFor(c.showtime!.id)} />
      )}

      <Dialog open={holdExpired} dismissible={false} onClose={() => {}} title="Se terminó el tiempo de apartado"
        description="Liberamos tus asientos para que otras personas puedan comprarlos. Tus boletos, alimentos y promociones siguen en tu carrito."
        footer={<Button block onClick={() => { c.setHold(null); nav('/comprar/asientos'); }}>Volver a elegir asientos</Button>}>
        <p className="text-sm text-muted">Intentaremos apartar de nuevo los mismos asientos ({c.seats.join(', ')}) si siguen disponibles.</p>
      </Dialog>

      <Dialog open={!!replace} onClose={() => setReplace(null)} title="Ya tienes una compra en curso"
        description={c.showtime ? `Tienes asientos apartados para «${getMovie(c.showtime.movieId)?.title}» en ${getCinema(c.showtime.cinemaId)?.name} a las ${time12(new Date(c.showtime.startsAt))}.` : undefined}
        footer={
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <Button block onClick={() => {
              if (!replace) return;
              if (replace.kind === 'movie') { c.setMovie(replace.movieId); nav('/comprar/funcion'); }
              else { c.setMovie(replace.showtime.movieId); c.setShowtime(replace.showtime); setCinema(replace.showtime.cinemaId); nav('/comprar/boletos'); }
              setReplace(null);
            }}>Empezar nueva compra</Button>
            <Button block variant="secondary" onClick={() => { setReplace(null); nav('/comprar'); }}>Continuar la compra actual</Button>
          </div>
        }>
        <p className="text-sm text-muted">
          Si empiezas una nueva compra de «{replace ? getMovie(replace.kind === 'movie' ? replace.movieId : replace.showtime.movieId)?.title : ''}», liberaremos esos asientos. Conservaremos tus boletos y alimentos.
        </p>
      </Dialog>

      <Dialog open={exitOpen} onClose={() => setExitOpen(false)} title="¿Quieres salir de la compra?"
        description="Puedes guardar tu avance y retomarlo desde el botón «Retomar» en la parte superior, o cancelar la compra."
        footer={
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <Button block onClick={() => { setExitOpen(false); nav('/'); }}>Guardar y salir</Button>
            <Button block variant="danger" onClick={() => { c.reset(); setExitOpen(false); toast({ tone: 'info', title: 'Compra cancelada', body: 'Liberamos tus asientos. No se realizó ningún cargo.' }); nav('/'); }}>Cancelar compra</Button>
          </div>
        }>
        {movie && <p className="text-sm text-muted">Compra en curso: <strong className="text-fg">{movie.title}</strong>{c.showtime ? ` · ${time12(new Date(c.showtime.startsAt))}` : ''}.</p>}
        {c.hold && <p className="mt-2 text-xs text-subtle">Tus asientos se mantienen apartados mientras dure el tiempo de apartado.</p>}
      </Dialog>
    </div>
  );
}

export default function CheckoutLayout() {
  return (
    <FlowActionProvider>
      <Inner />
    </FlowActionProvider>
  );
}
