import type { Movie } from '../../domain/types';
import { cn } from '../../lib/format';

/**
 * Póster generado por código a partir de la paleta de cada película.
 * Reemplazable por la imagen oficial (prop `src`) cuando exista la API de medios.
 */
function Motif({ motif, accent }: { motif: Movie['art']['motif']; accent: string }) {
  const s = { stroke: accent, fill: 'none', strokeOpacity: 0.5 } as const;
  switch (motif) {
    case 'rings':
      return <g {...s} strokeWidth="2">{[30, 52, 74, 96].map((r) => <circle key={r} cx="140" cy="95" r={r} />)}</g>;
    case 'mountains':
      return <g><path d="M0 220 60 140l40 50 40-80 60 110v60H0Z" fill={accent} fillOpacity="0.22" /><path d="M0 250 50 190l50 40 50-60 50 70v60H0Z" fill={accent} fillOpacity="0.32" /><circle cx="150" cy="70" r="20" fill={accent} fillOpacity="0.6" /></g>;
    case 'grid':
      return <g {...s} strokeWidth="1">{Array.from({ length: 12 }, (_, i) => <line key={`h${i}`} x1="0" x2="200" y1={150 + i * i * 1.4} y2={150 + i * i * 1.4} />)}{Array.from({ length: 11 }, (_, i) => <line key={`v${i}`} x1={100} y1={150} x2={-100 + i * 40} y2={300} />)}<circle cx="100" cy="110" r="38" fill={accent} fillOpacity="0.35" stroke="none" /></g>;
    case 'sun':
      return <g><circle cx="100" cy="120" r="56" fill={accent} fillOpacity="0.45" />{Array.from({ length: 6 }, (_, i) => <rect key={i} x="30" y={110 + i * 12} width="140" height="4" fill="#000" fillOpacity="0.18" />)}</g>;
    case 'waves':
      return <g {...s} strokeWidth="2.5">{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-10 ${150 + i * 18} Q 40 ${135 + i * 18} 100 ${150 + i * 18} T 210 ${150 + i * 18}`} />)}</g>;
    case 'stars':
      return <g fill={accent}>{Array.from({ length: 28 }, (_, i) => <circle key={i} cx={(i * 73) % 200} cy={(i * 41) % 190} r={(i % 3) + 0.8} fillOpacity={0.4 + (i % 4) * 0.15} />)}<circle cx="148" cy="60" r="24" fillOpacity="0.55" /></g>;
    case 'bars':
      return <g fill={accent}>{Array.from({ length: 14 }, (_, i) => { const h = 30 + ((i * 37) % 110); return <rect key={i} x={6 + i * 14} y={230 - h} width="8" height={h} rx="3" fillOpacity="0.45" />; })}</g>;
    case 'orbit':
      return <g {...s} strokeWidth="1.6"><ellipse cx="100" cy="110" rx="90" ry="26" transform="rotate(-18 100 110)" /><ellipse cx="100" cy="110" rx="70" ry="18" transform="rotate(22 100 110)" /><circle cx="100" cy="110" r="22" fill={accent} fillOpacity="0.5" stroke="none" /><circle cx="176" cy="84" r="5" fill={accent} stroke="none" /></g>;
  }
}

export function Poster({ movie, className, showTitle = true, wide = false }: { movie: Movie; className?: string; showTitle?: boolean; wide?: boolean }) {
  const { from, to, accent, motif } = movie.art;
  const gid = `g-${movie.id}${wide ? '-w' : ''}`;
  return (
    <div className={cn('relative overflow-hidden bg-ink-800', wide ? 'aspect-[16/9]' : 'aspect-[2/3]', className)} role="img" aria-label={`Póster de ${movie.title}`}>
      <svg viewBox={wide ? '0 0 356 200' : '0 0 200 300'} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${gid})`} />
        <g transform={wide ? 'translate(150 -40) scale(1.1)' : undefined}><Motif motif={motif} accent={accent} /></g>
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      {showTitle && (
        <div className="absolute inset-x-0 bottom-0 p-3">
          {movie.eventLabel && <p className="mb-1 text-[0.62rem] font-bold uppercase tracking-[0.14em]" style={{ color: accent }}>{movie.eventLabel}</p>}
          <p className="text-[0.95rem] font-extrabold uppercase leading-[1.05] tracking-tight text-white text-balance drop-shadow">{movie.title}</p>
        </div>
      )}
    </div>
  );
}
