import { Dialog } from '../ui/Dialog';
import { useUi } from '../../store/ui';
import { useDemoSettings } from '../../services/demoSettings';
import { TEST_CARDS } from '../../lib/card';
import { DEMO_CODES } from '../../data/promotions';
import { cn } from '../../lib/format';
import { Button } from '../ui/Button';
import { toast } from '../../store/toasts';

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-ink-850 p-3">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" className={cn('mt-0.5 flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-300', checked ? 'bg-brand-500' : 'bg-ink-700')}>
        <span className={cn('h-5 w-5 rounded-full bg-white transition-transform', checked && 'translate-x-5')} />
      </span>
      <span><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-muted">{hint}</span></span>
    </label>
  );
}

/** Panel para QA: reproduce errores de conexión, carga lenta, asiento tomado y pago rechazado. */
export function DemoPanel() {
  const { demoPanelOpen, setDemoPanel } = useUi();
  const s = useDemoSettings();
  return (
    <Dialog open={demoPanelOpen} onClose={() => setDemoPanel(false)} title="Herramientas de prueba" description="Esta versión usa datos simulados. Aquí puedes reproducir situaciones difíciles para evaluar la experiencia.">
      <div className="space-y-3">
        <fieldset>
          <legend className="label">Velocidad de la red simulada</legend>
          <div className="grid grid-cols-3 gap-2">
            {(['rapida', 'normal', 'lenta'] as const).map((l) => (
              <button key={l} type="button" aria-pressed={s.latency === l} onClick={() => s.set({ latency: l })} className={cn('rounded-xl border px-3 py-2 text-sm font-semibold', s.latency === l ? 'border-brand-500 bg-brand-500/15 text-white' : 'border-line text-muted')}>
                {l === 'rapida' ? 'Rápida' : l === 'normal' ? 'Normal' : 'Lenta (3 s)'}
              </button>
            ))}
          </div>
        </fieldset>
        <Toggle checked={s.failNextRequest} onChange={(v) => s.set({ failNextRequest: v })} label="Simular error de conexión" hint="La siguiente solicitud fallará una vez (carga de datos, apartado o pago)." />
        <Toggle checked={s.seatConflictOnHold} onChange={(v) => s.set({ seatConflictOnHold: v })} label="Simular asiento tomado por otra persona" hint="Al confirmar asientos, el último elegido dejará de estar disponible." />
        <Toggle checked={s.forcePaymentDecline} onChange={(v) => s.set({ forcePaymentDecline: v })} label="Simular pago rechazado" hint="El siguiente pago será rechazado por el banco simulado." />

        <div className="rounded-2xl border border-line bg-ink-850 p-3">
          <p className="text-sm font-semibold">Tarjetas de prueba</p>
          <ul className="mt-2 space-y-1 text-xs text-muted">
            {TEST_CARDS.map((c) => <li key={c.number}><code className="font-mono text-fg">{c.number}</code> · {c.brand} · {c.result}</li>)}
          </ul>
          <p className="mt-2 text-xs text-subtle">Usa cualquier fecha futura y cualquier CVV de 3 dígitos. No captures datos de tarjetas reales.</p>
        </div>
        <div className="rounded-2xl border border-line bg-ink-850 p-3">
          <p className="text-sm font-semibold">Códigos de prueba</p>
          <p className="mt-1 text-xs text-muted">Cinepass: <code className="font-mono text-fg">{DEMO_CODES.cinepass.join(', ')}</code></p>
          <p className="mt-1 text-xs text-muted">Folios: <code className="font-mono text-fg">{DEMO_CODES.folios.join(', ')}</code></p>
        </div>
        <Button variant="danger" block icon="trash" onClick={() => {
          for (const k of ['cx-checkout', 'cx-orders', 'cx-account', 'cx-preferences', 'cx-sold-seats']) localStorage.removeItem(k);
          toast({ tone: 'info', title: 'Datos de la demostración borrados', body: 'Recargando…' });
          window.setTimeout(() => window.location.assign(import.meta.env.VITE_SINGLE_FILE ? '#/' : import.meta.env.BASE_URL), 600);
        }}>Borrar datos guardados de la demostración</Button>
      </div>
    </Dialog>
  );
}
