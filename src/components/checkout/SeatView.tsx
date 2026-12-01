import type { SeatMap } from '../../domain/types';

/**
 * "Vista desde tu asiento": perspectiva aproximada de la pantalla según fila y columna
 * del asiento elegido, con una recomendación en texto (no depende sólo de la imagen).
 */
export function SeatView({ map, seatId }: { map: SeatMap; seatId: string | null }) {
  const seat = seatId ? map.seats.find((s) => s.id === seatId) : null;
  if (!seat) return null;
  const rowIdx = map.rows.indexOf(seat.row);
  const depth = rowIdx / Math.max(1, map.rows.length - 1); // 0 = frente, 1 = fondo
  const side = (seat.col - (map.columns + 1) / 2) / (map.columns / 2); // -1 izquierda, 1 derecha
  const w = 250 - depth * 120; // la pantalla se ve más pequeña desde atrás
  const skew = side * 22;
  const cx = 150 - side * 30;
  const top = 26 - depth * 6;
  const h = w * 0.42;
  const left = cx - w / 2, right = cx + w / 2;
  const pts = `${left},${top + Math.max(0, skew)} ${right},${top + Math.max(0, -skew)} ${right},${top + h - Math.max(0, -skew)} ${left},${top + h - Math.max(0, skew)}`;
  const verdict = depth < 0.25 ? 'Muy cerca: tendrás que mover la cabeza para ver toda la pantalla.'
    : depth > 0.85 ? 'Al fondo: vista completa, pantalla un poco más pequeña.'
    : Math.abs(side) > 0.6 ? 'Vista lateral: la imagen se verá en ángulo.'
    : 'Zona ideal: buena distancia y vista centrada.';
  const ideal = verdict.startsWith('Zona ideal');
  return (
    <figure className="surface-2 flex items-center gap-4 p-3 animate-fade-in">
      <svg viewBox="0 0 300 150" className="w-36 shrink-0 sm:w-44" role="img" aria-label={`Vista aproximada desde el asiento ${seat.id}`}>
        <defs>
          <linearGradient id="sv-screen" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#93b2ff" /><stop offset="1" stopColor="#2f6bff" /></linearGradient>
          <radialGradient id="sv-glow" cx="0.5" cy="0.2" r="0.8"><stop offset="0" stopColor="#2f6bff" stopOpacity="0.35" /><stop offset="1" stopColor="#2f6bff" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width="300" height="150" rx="14" fill="#040a1c" />
        <rect width="300" height="150" rx="14" fill="url(#sv-glow)" />
        <polygon points={pts} fill="url(#sv-screen)" opacity="0.9" style={{ transition: 'all .35s cubic-bezier(.2,.8,.2,1)' }} />
        {Array.from({ length: Math.min(4, rowIdx) }, (_, i) => (
          <path key={i} d={`M${20 + i * 4} ${150 - (i + 1) * 13} Q150 ${138 - (i + 1) * 13} ${280 - i * 4} ${150 - (i + 1) * 13}`} stroke="#25417e" strokeWidth="7" fill="none" strokeLinecap="round" />
        ))}
      </svg>
      <figcaption className="min-w-0 text-sm">
        <p className="font-bold">Vista desde {seat.id}</p>
        <p className={ideal ? 'text-ok-400' : 'text-muted'}>{verdict}</p>
        <p className="mt-1 text-[0.7rem] text-subtle">Representación aproximada.</p>
      </figcaption>
    </figure>
  );
}
