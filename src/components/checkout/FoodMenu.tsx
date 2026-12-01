import { useMemo, useRef, useState } from 'react';
import { FOOD, FOOD_CATEGORIES } from '../../data/food';
import type { FoodCategory, FoodProduct } from '../../domain/types';
import { useCheckout } from '../../store/checkout';
import { QuantityStepper, Badge } from '../ui/Misc';
import { money, cn } from '../../lib/format';

function ProductCard({ p }: { p: FoodProduct }) {
  const food = useCheckout((s) => s.food);
  const setQty = useCheckout((s) => s.setFoodQty);
  const [variant, setVariant] = useState(p.variants.length > 2 ? p.variants[1].id : p.variants[0].id);
  const v = p.variants.find((x) => x.id === variant)!;
  const key = `${p.id}:${variant}`;
  const qty = food[key] ?? 0;
  const inCart = p.variants.reduce((s, x) => s + (food[`${p.id}:${x.id}`] ?? 0), 0);
  return (
    <article className={cn('surface flex flex-col overflow-hidden transition-colors', inCart > 0 && 'border-brand-500/60')}>
      <div className="relative grid h-28 place-items-center" style={{ background: `radial-gradient(circle at 50% 70%, ${p.tint}55, transparent 70%), linear-gradient(180deg, ${p.tint}22, transparent)` }}>
        <span className="text-5xl drop-shadow-lg" role="img" aria-label={p.name}>{p.emoji}</span>
        <div className="absolute top-2 left-2 flex gap-1">
          {p.badge && <Badge tone="gold">{p.badge}</Badge>}
          {p.soldOut && <Badge tone="bad">Agotado</Badge>}
          {inCart > 0 && <Badge tone="brand">{inCart} en tu compra</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-bold">{p.name}</h3>
        <p className="mt-1 flex-1 text-xs text-muted">{p.description}</p>
        {p.variants.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Tamaño de ${p.name}`}>
            {p.variants.map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={x.id === variant} onClick={() => setVariant(x.id)} disabled={p.soldOut}
                className={cn('rounded-lg border px-2.5 py-1 text-xs font-semibold', x.id === variant ? 'border-brand-500 bg-brand-500/15 text-white' : 'border-line-strong text-muted hover:text-white')}>
                {x.label}{(food[`${p.id}:${x.id}`] ?? 0) > 0 ? ` (${food[`${p.id}:${x.id}`]})` : ''}
              </button>
            ))}
          </div>
        )}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-lg font-extrabold tabular-nums">{money(v.price)}</p>
            {qty > 0 && <p className="text-[0.7rem] text-muted">Subtotal {money(v.price * qty)}</p>}
          </div>
          {p.soldOut ? <span className="text-xs font-semibold text-subtle">No disponible hoy</span> : (
            <QuantityStepper size="sm" value={qty} max={20} onChange={(n) => setQty(key, n)} label={`${p.name}${p.variants.length > 1 ? ` ${v.label}` : ''}`} />
          )}
        </div>
      </div>
    </article>
  );
}

/** Dulcería como tienda moderna, con categorías fijas y sin distraer del flujo. */
export function FoodMenu() {
  const [cat, setCat] = useState<FoodCategory | 'todo'>('todo');
  const top = useRef<HTMLDivElement>(null);
  const list = useMemo(() => FOOD.filter((f) => cat === 'todo' || f.category === cat), [cat]);
  const groups = cat === 'todo' ? FOOD_CATEGORIES.map((c) => ({ c, items: list.filter((f) => f.category === c.id) })) : [{ c: FOOD_CATEGORIES.find((x) => x.id === cat)!, items: list }];
  return (
    <div ref={top}>
      <div className="scrollbar-none sticky top-[calc(var(--header-h)+4.5rem)] z-20 -mx-4 flex gap-2 overflow-x-auto bg-ink-950/95 px-4 py-2 backdrop-blur sm:mx-0 sm:px-0" role="tablist" aria-label="Categorías de alimentos">
        {[{ id: 'todo' as const, label: 'Todo', emoji: '✨' }, ...FOOD_CATEGORIES].map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)}
            className={cn('shrink-0 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors', cat === c.id ? 'border-brand-500 bg-brand-500 text-white' : 'border-line-strong text-muted hover:text-white')}>
            <span aria-hidden="true">{c.emoji}</span> {c.label}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-8">
        {groups.filter((g) => g.items.length).map(({ c, items }) => (
          <section key={c.id} aria-labelledby={`fc-${c.id}`}>
            <h2 id={`fc-${c.id}`} className="mb-3 text-lg font-bold">{c.label}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
