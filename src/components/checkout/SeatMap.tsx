import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Seat, SeatMap as SeatMapT } from '../../domain/types';
import { cn } from '../../lib/format';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/Button';

export function SeatLegend({ hasWheelchair }: { hasWheelchair: boolean }) {
  const item = (cls: string, label: string, inner?: React.ReactNode) => (
    <li className="flex items-center gap-2">
      <span className={cn('grid h-6 w-6 place-items-center rounded-md text-[0.6rem]', cls)} aria-hidden="true">{inner}</span>
      <span>{label}</span>
    </li>
  );
  return (
    <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted" aria-label="Leyenda del mapa de asientos">
      {item('border-2 border-brand-300/70 bg-transparent', 'Disponible')}
      {item('bg-brand-500 text-white', 'Tu selección', <Icon name="check" size={14} />)}
      {item('bg-ink-700 text-ink-600', 'Ocupado', <Icon name="x" size={12} />)}
      {hasWheelchair && item('border-2 border-teal-300/80 text-teal-300', 'Silla de ruedas', <Icon name="wheelchair" size={14} />)}
      {hasWheelchair && item('border-2 border-dashed border-teal-300/60', 'Acompañante')}
    </ul>
  );
}

function seatLabel(s: Seat, selected: boolean): string {
  const kind = s.kind === 'wheelchair' ? ', espacio para silla de ruedas' : s.kind === 'companion' ? ', asiento para acompañante' : '';
  const state = selected ? 'seleccionado' : s.state === 'occupied' ? 'ocupado' : 'disponible';
  return `Fila ${s.row}, asiento ${s.number}${kind}, ${state}`;
}

/**
 * Mapa de asientos: pantalla de referencia, filas rotuladas a ambos lados,
 * estados con forma + color + icono (no sólo color), zoom y navegación con flechas.
 */
export function SeatMap({ map, selected, onToggle, room, flash = [] }: {
  map: SeatMapT;
  selected: string[];
  onToggle: (seat: Seat) => void;
  room: number;
  flash?: string[];
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [base, setBase] = useState(28);
  const [zoom, setZoom] = useState(1);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [narrow, setNarrow] = useState(false);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      // Ancho disponible = contenedor − relleno (16) − etiquetas de fila (20 px + separación, una o dos).
      const isNarrow = el.clientWidth < 480;
      const gapGuess = (el.clientWidth - 60) / map.columns < 22 ? 3 : 5;
      const w = el.clientWidth - 16 - (isNarrow ? 1 : 2) * (20 + gapGuess) - 2;
      const size = Math.floor((w - (map.columns - 1) * gapGuess) / map.columns);
      setBase(Math.max(9, Math.min(34, size)));
      setNarrow(el.clientWidth < 480);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [map.columns]);

  const size = Math.round(base * zoom);
  const gap = size < 22 ? 3 : 5;
  const firstFocusable = selected[0] ?? map.seats.find((s) => s.state === 'available')?.id ?? map.seats[0]?.id;
  const tabId = focusId && map.seats.some((s) => s.id === focusId) ? focusId : firstFocusable;

  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    const d = keys[e.key];
    if (!d) return;
    e.preventDefault();
    const cur = map.seats.find((s) => s.id === tabId);
    if (!cur) return;
    const r = map.rows.indexOf(cur.row) + d[0];
    const row = map.rows[r];
    if (!row) return;
    const inRow = map.seats.filter((s) => s.row === row);
    let target: Seat | undefined;
    if (d[0] !== 0) target = inRow.reduce((best, s) => (Math.abs(s.col - cur.col) < Math.abs(best.col - cur.col) ? s : best), inRow[0]);
    else target = inRow.find((s) => s.number === cur.number + d[1]);
    if (target) {
      setFocusId(target.id);
      requestAnimationFrame(() => wrapRef.current?.querySelector<HTMLButtonElement>(`[data-seat="${target!.id}"]`)?.focus());
    }
  };

  useEffect(() => {
    if (flash.length) wrapRef.current?.querySelector(`[data-seat="${flash[0]}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [flash]);

  const rowSeats = (row: string) => map.seats.filter((s) => s.row === row);

  return (
    <div className="relative">
      <div className="absolute top-0 right-0 z-10 flex gap-1 rounded-xl border border-line bg-ink-900/90 p-1">
        <IconButton icon="zoom-out" label="Alejar mapa" size={34} onClick={() => setZoom((z) => Math.max(1, +(z - (base < 20 ? 0.45 : 0.2)).toFixed(2)))} disabled={zoom <= 1} />
        <IconButton icon="zoom-in" label="Acercar mapa" size={34} className={base < 20 && zoom === 1 ? 'text-brand-300 ring-1 ring-brand-500/60' : undefined} onClick={() => setZoom((z) => Math.min(2.4, +(z + (base < 20 ? 0.45 : 0.2)).toFixed(2)))} disabled={zoom >= 2.4} />
      </div>
      <div className="mx-auto mb-5 max-w-md pt-10 text-center sm:pt-2" aria-hidden="true">
        <svg viewBox="0 0 300 30" className="w-full"><path d="M10 26 Q150 -6 290 26" fill="none" stroke="url(#scr)" strokeWidth="4" strokeLinecap="round" /><defs><linearGradient id="scr" x1="0" x2="1"><stop offset="0" stopColor="#5d8dff" stopOpacity="0.2" /><stop offset="0.5" stopColor="#93b2ff" /><stop offset="1" stopColor="#5d8dff" stopOpacity="0.2" /></linearGradient></defs></svg>
        <p className="-mt-1 text-[0.7rem] font-bold uppercase tracking-[0.3em] text-subtle">Pantalla · Sala {room}</p>
      </div>
      <div ref={wrapRef} className="overflow-auto overscroll-contain pb-2" style={{ maxHeight: '62vh', maskImage: zoom > 1 ? 'linear-gradient(90deg, transparent 0, #000 12px, #000 calc(100% - 12px), transparent 100%)' : undefined }}>
        <div
          role="grid"
          aria-label={`Mapa de asientos de la sala ${room}. Usa las flechas para moverte y Enter para elegir.`}
          onKeyDown={move}
          className="mx-auto w-max select-none px-2"
        >
          {map.rows.map((row) => (
            <div role="row" key={row} className="flex items-center" style={{ gap, marginBottom: gap }}>
              <span role="rowheader" className="w-5 shrink-0 text-center text-xs font-bold text-subtle" aria-label={`Fila ${row}`}>{row}</span>
              <div className="relative" style={{ width: map.columns * size + (map.columns - 1) * gap, height: size }}>
                {rowSeats(row).map((s) => {
                  const sel = selected.includes(s.id);
                  const occ = s.state === 'occupied' && !sel;
                  const isFlash = flash.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="gridcell"
                      data-seat={s.id}
                      tabIndex={s.id === tabId ? 0 : -1}
                      aria-label={seatLabel(s, sel)}
                      aria-pressed={occ ? undefined : sel}
                      aria-disabled={occ || undefined}
                      onFocus={() => setFocusId(s.id)}
                      onClick={() => !occ && onToggle(s)}
                      className={cn(
                        'absolute grid place-items-center rounded-[28%] font-bold tabular-nums transition-[background-color,transform,border-color] duration-150',
                        sel && 'z-[1] bg-brand-500 text-white shadow-[0_0_0_3px_rgb(47_107_255/0.35)] animate-pop',
                        occ && 'cursor-not-allowed bg-ink-700 text-ink-600',
                        !sel && !occ && s.kind === 'standard' && 'border-2 border-brand-300/60 text-brand-300/90 hover:scale-110 hover:border-brand-300 hover:bg-brand-500/20',
                        !sel && !occ && s.kind === 'wheelchair' && 'border-2 border-teal-300/80 text-teal-300 hover:bg-teal-400/15',
                        !sel && !occ && s.kind === 'companion' && 'border-2 border-dashed border-teal-300/60 text-teal-200 hover:bg-teal-400/10',
                        isFlash && 'ring-4 ring-bad-500/70',
                      )}
                      style={{ width: size, height: size, left: (s.col - 1) * (size + gap), fontSize: Math.max(8, size * 0.36) }}
                    >
                      {sel ? <Icon name="check" size={Math.max(12, size * 0.55)} /> : occ ? <Icon name="x" size={Math.max(10, size * 0.42)} /> : s.kind === 'wheelchair' ? <Icon name="wheelchair" size={Math.max(12, size * 0.6)} /> : size >= 22 ? s.number : ''}
                    </button>
                  );
                })}
              </div>
              {!narrow && <span className="w-5 shrink-0 text-center text-xs font-bold text-subtle" aria-hidden="true">{row}</span>}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-1 text-center text-[0.72rem] text-subtle">
        {base < 20 && zoom === 1 ? 'Toca «+» para acercar y elegir con precisión, o usa «Mejores asientos». ' : ''}
        Numeración de izquierda a derecha, viendo hacia la pantalla.
      </p>
    </div>
  );
}
