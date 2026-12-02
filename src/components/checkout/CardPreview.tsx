import { BRAND_LABEL, cardLength, digitsOnly } from '../../lib/card';
import { cn } from '../../lib/format';
import type { CardBrand } from '../../domain/types';

const BRAND_BG: Record<CardBrand, string> = {
  visa: 'linear-gradient(135deg, #2d5bff 0%, #1733a8 55%, #0b1b5e 100%)',
  mastercard: 'linear-gradient(135deg, #3a3a46 0%, #1f1f29 55%, #5a1a1a 100%)',
  amex: 'linear-gradient(135deg, #1aa39a 0%, #0f6e68 55%, #0b3f45 100%)',
  desconocida: 'linear-gradient(135deg, #2b3550 0%, #182038 60%, #0c1226 100%)',
};

/** Grupos de dígitos que se ven en la tarjeta según la marca. */
function groups(brand: CardBrand): number[] {
  return brand === 'amex' ? [4, 6, 5] : [4, 4, 4, 4];
}

function maskedNumber(num: string, brand: CardBrand): string {
  const d = digitsOnly(num).slice(0, cardLength(brand));
  let i = 0;
  return groups(brand).map((n) => Array.from({ length: n }, () => d[i++] ?? '•').join('')).join(' ');
}

function BrandMark({ brand }: { brand: CardBrand }) {
  if (brand === 'mastercard') {
    return (
      <span className="flex items-center" aria-hidden>
        <span className="h-7 w-7 rounded-full bg-[#eb001b]" />
        <span className="-ml-3 h-7 w-7 rounded-full bg-[#f79e1b] mix-blend-screen opacity-90" />
      </span>
    );
  }
  if (brand === 'visa') return <span className="text-2xl font-black italic tracking-tight text-white">VISA</span>;
  if (brand === 'amex') return <span className="rounded bg-white/90 px-1.5 py-0.5 text-[11px] font-black tracking-wide text-[#0f6e68]">AMERICAN EXPRESS</span>;
  return <span className="text-xs font-semibold text-white/60">Tarjeta</span>;
}

/**
 * Vista previa de la tarjeta que se llena mientras se escribe. Gira para mostrar el reverso al
 * capturar el código de seguridad (en American Express el código está al frente).
 * Es decorativa: los campos del formulario tienen toda la información accesible.
 */
export function CardPreview({ number, holder, exp, cvv, brand, focus }: {
  number: string; holder: string; exp: string; cvv: string; brand: CardBrand | null; focus: string | null;
}) {
  const b = brand ?? 'desconocida';
  const flipped = focus === 'cvv' && b !== 'amex';
  const need = b === 'amex' ? 4 : 3;
  const cvvMask = (cvv + '•'.repeat(need)).slice(0, need);
  const hl = (k: string) => (focus === k ? 'ring-2 ring-white/70 bg-white/10' : 'ring-0');

  return (
    <div className="card-3d mx-auto w-full max-w-[340px] select-none" aria-hidden>
      <div className={cn('card-3d-inner aspect-[1.586/1] w-full', flipped && 'is-flipped')}>
        {/* Frente */}
        <div className="card-face overflow-hidden rounded-2xl p-[6%] text-white shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)] transition-[background] duration-500" style={{ background: BRAND_BG[b] }}>
          <div className="pointer-events-none absolute -top-1/3 -right-1/4 h-full w-3/4 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex h-full flex-col justify-between">
            <div className="flex items-start justify-between">
              <span className="h-[18%] min-h-7 w-[16%] min-w-10 rounded-md bg-gradient-to-br from-[#f6d27a] to-[#b98a2e] shadow-inner" />
              <span key={b} className="animate-pop"><BrandMark brand={b} /></span>
            </div>
            <p className={cn('rounded-md px-1 font-mono text-[clamp(15px,5.4vw,21px)] tracking-[0.12em] whitespace-nowrap tabular-nums transition', hl('card'))}>{maskedNumber(number, b)}</p>
            <div className="flex items-end justify-between gap-3 text-[11px]">
              <div className={cn('min-w-0 flex-1 rounded-md px-1 transition', hl('holder'))}>
                <p className="text-[9px] tracking-wider text-white/60 uppercase">Titular</p>
                <p className="truncate text-sm font-semibold tracking-wide uppercase">{holder.trim() || 'Nombre del titular'}</p>
              </div>
              {b === 'amex' && (
                <div className={cn('rounded-md px-1 transition', hl('cvv'))}>
                  <p className="text-[9px] tracking-wider text-white/60 uppercase">Código</p>
                  <p className="font-mono text-sm font-semibold">{cvvMask}</p>
                </div>
              )}
              <div className={cn('rounded-md px-1 transition', hl('exp'))}>
                <p className="text-[9px] tracking-wider text-white/60 uppercase">Vence</p>
                <p className="font-mono text-sm font-semibold">{exp || 'MM/AA'}</p>
              </div>
            </div>
          </div>
        </div>
        {/* Reverso */}
        <div className="card-face card-face-back overflow-hidden rounded-2xl text-white shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)]" style={{ background: BRAND_BG[b] }}>
          <div className="mt-[9%] h-[18%] bg-black/80" />
          <div className="mx-[6%] mt-[7%] flex items-center gap-2">
            <div className="h-9 flex-1 rounded bg-[repeating-linear-gradient(90deg,#e9edf5_0_6px,#d5dbe7_6px_12px)]" />
            <div className="grid h-9 min-w-14 place-items-center rounded bg-white px-2 font-mono text-base font-bold text-ink-950 ring-2 ring-warn-400">{cvvMask}</div>
          </div>
          <p className="mx-[6%] mt-3 text-[10px] text-white/70">Código de seguridad: {need} dígitos al reverso.</p>
          <span className="absolute right-[6%] bottom-[8%]"><BrandMark brand={b} /></span>
        </div>
      </div>
      {brand && brand !== 'desconocida' && <p className="mt-2 text-center text-xs text-subtle">{BRAND_LABEL[brand]} · {cardLength(brand)} dígitos</p>}
    </div>
  );
}
