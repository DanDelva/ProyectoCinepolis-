import { useState } from 'react';
import { PROMOTIONS } from '../../data/promotions';
import { PROMO_STATE_LABEL, isValidCode, type PromoState } from '../../domain/promotions';
import { useOrder } from '../../hooks/useOrder';
import { Badge, InfoTip } from '../ui/Misc';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { LoginDialog } from '../club/LoginDialog';
import { toast } from '../../store/toasts';
import { cn, money } from '../../lib/format';
import type { PromoKind } from '../../domain/types';

const TONE: Record<PromoState, 'ok' | 'club' | 'neutral' | 'brand' | 'bad'> = {
  available: 'ok', 'requires-account': 'club', 'not-applicable': 'neutral', applied: 'brand', invalid: 'bad',
};

function CodeInput({ promoId, onApply }: { promoId: string; onApply: (codes: string[]) => void }) {
  const [codes, setCodes] = useState<string[]>(['']);
  const [touched, setTouched] = useState(false);
  const invalid = codes.map((c) => c.trim() !== '' && !isValidCode(promoId, c));
  const dup = codes.map((c, i) => c.trim() !== '' && codes.findIndex((x) => x.trim().toUpperCase() === c.trim().toUpperCase()) !== i);
  const filled = codes.filter((c) => c.trim());
  const ok = filled.length > 0 && !invalid.some(Boolean) && !dup.some(Boolean);
  const example = promoId === 'cinepass' ? 'CINEPASS-1234' : 'FOLIO-2026-A';
  return (
    <div className="mt-3 space-y-2">
      {codes.map((c, i) => (
        <div key={i}>
          <div className="flex gap-2">
            <label className="sr-only" htmlFor={`code-${promoId}-${i}`}>Código {i + 1}</label>
            <input id={`code-${promoId}-${i}`} className="field h-10 py-0 font-mono uppercase" placeholder={example} value={c} autoComplete="off"
              aria-invalid={touched && (invalid[i] || dup[i])}
              onChange={(e) => setCodes((p) => p.map((x, k) => (k === i ? e.target.value.toUpperCase() : x)))} />
            {codes.length > 1 && <Button size="sm" variant="ghost" icon="trash" aria-label={`Quitar código ${i + 1}`} onClick={() => setCodes((p) => p.filter((_, k) => k !== i))} />}
          </div>
          {touched && invalid[i] && <p className="mt-1 text-xs font-semibold text-bad-400">Este código no tiene el formato correcto ({example}). Revisa letras y guiones.</p>}
          {touched && dup[i] && <p className="mt-1 text-xs font-semibold text-bad-400">Ya capturaste este código.</p>}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="ghost" icon="plus" onClick={() => setCodes((p) => [...p, ''])}>Agregar otro código</Button>
        <Button size="sm" onClick={() => { setTouched(true); if (ok) onApply(filled.map((x) => x.trim().toUpperCase())); }}>Aplicar</Button>
      </div>
    </div>
  );
}

/**
 * Promociones como opción secundaria (H-02): nunca tapan la selección de boletos y cada
 * una declara su estado con etiqueta textual: Disponible / Requiere cuenta / No aplicable /
 * Promoción aplicada / Promoción no válida.
 */
export function PromotionsPanel({ kind, defaultOpen = false }: { kind: PromoKind; defaultOpen?: boolean }) {
  const { checkout: c, totals, account } = useOrder();
  const [open, setOpen] = useState(defaultOpen || (kind === 'tickets' ? !!c.ticketPromo : !!c.foodPromoId));
  const [login, setLogin] = useState(false);
  const [codeFor, setCodeFor] = useState<string | null>(null);
  const promos = PROMOTIONS.filter((p) => p.kind === kind);
  const evals = totals.promoEvaluations;
  const available = promos.filter((p) => evals[p.id].state === 'available').length;
  const applied = promos.find((p) => evals[p.id].state === 'applied');

  const apply = (id: string, codes: string[] = []) => {
    if (kind === 'tickets') {
      const prev = c.ticketPromo?.id;
      c.applyTicketPromo(id, codes);
      const name = PROMOTIONS.find((p) => p.id === id)?.name;
      toast({ tone: 'success', title: `${name}: promoción aplicada`, body: prev && prev !== id ? `Reemplazó a ${PROMOTIONS.find((p) => p.id === prev)?.name}; sólo se puede usar una promoción de boletos por compra.` : undefined });
    } else {
      c.setFoodPromo(id);
      toast({ tone: 'success', title: 'Promoción aplicada a tus alimentos' });
    }
    setCodeFor(null);
  };
  const remove = () => (kind === 'tickets' ? c.removeTicketPromo() : c.setFoodPromo(null));

  return (
    <section className="surface overflow-hidden" aria-labelledby={`promo-h-${kind}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 p-4 text-left hover:bg-ink-850">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold-400/15 text-gold-400"><Icon name="tag" /></span>
        <span className="min-w-0 flex-1">
          <span id={`promo-h-${kind}`} className="block font-bold">{kind === 'tickets' ? 'Promociones, Cinepass y Folios' : 'Promociones de alimentos'} <span className="font-normal text-subtle">(opcional)</span></span>
          <span className="block text-xs text-muted">
            {applied ? <span className="font-semibold text-brand-300">{applied.name} aplicada · −{money(evals[applied.id].discount)}</span> : available > 0 ? `${available} ${available === 1 ? 'promoción disponible' : 'promociones disponibles'} para tu compra` : 'Consulta qué beneficios aplican a esta función'}
          </span>
        </span>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} className="text-subtle" />
      </button>
      {open && (
        <div className="space-y-2 border-t border-line p-4 animate-fade-in">
          {!account && promos.some((p) => p.requiresAccount) && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-club-500/30 bg-club-500/10 p-3">
              <p className="min-w-0 flex-1 text-sm"><span className="font-semibold text-club-400">¿Eres socio Club Cinépolis?</span> <span className="text-muted">Inicia sesión para usar tus beneficios. Si no, puedes continuar como invitado.</span></p>
              <Button size="sm" variant="club" onClick={() => setLogin(true)}>Iniciar sesión</Button>
            </div>
          )}
          <ul className="space-y-2">
            {promos.map((p) => {
              const ev = evals[p.id];
              return (
                <li key={p.id} className={cn('rounded-xl border p-3', ev.state === 'applied' ? 'border-brand-500/60 bg-brand-500/10' : ev.state === 'invalid' ? 'border-bad-500/50 bg-bad-500/5' : 'border-line bg-ink-850')}>
                  <div className="flex flex-wrap items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {p.name}
                        <Badge tone={TONE[ev.state]}>{ev.state === 'applied' && <Icon name="check" size={12} />}{PROMO_STATE_LABEL[ev.state]}</Badge>
                        <InfoTip label={`Condiciones de ${p.name}`}><strong className="block">{p.description}</strong><span className="mt-1 block">Vigencia: {p.validity}.</span><span className="mt-1 block">{p.restrictions.join(' · ')}.</span></InfoTip>
                      </p>
                      <p className="mt-0.5 text-xs text-muted">{ev.reason}</p>
                    </div>
                    <div className="shrink-0">
                      {ev.state === 'available' && !p.requiresCode && <Button size="sm" variant="secondary" onClick={() => apply(p.id)}>Aplicar</Button>}
                      {ev.state === 'available' && p.requiresCode && codeFor !== p.id && <Button size="sm" variant="secondary" onClick={() => setCodeFor(p.id)}>Capturar código</Button>}
                      {ev.state === 'requires-account' && <Button size="sm" variant="ghost" onClick={() => setLogin(true)}>Iniciar sesión</Button>}
                      {(ev.state === 'applied' || ev.state === 'invalid') && <Button size="sm" variant="ghost" icon="x" onClick={remove}>Quitar</Button>}
                    </div>
                  </div>
                  {codeFor === p.id && ev.state === 'available' && <CodeInput promoId={p.id} onApply={(codes) => apply(p.id, codes)} />}
                </li>
              );
            })}
          </ul>
          {kind === 'tickets' && <p className="text-xs text-subtle">Sólo puedes usar una promoción de boletos por compra. Para probar, consulta los códigos en «Herramientas de prueba».</p>}
        </div>
      )}
      <LoginDialog open={login} onClose={() => setLogin(false)} />
    </section>
  );
}
