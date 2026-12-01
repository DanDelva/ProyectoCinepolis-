import { PROMOTIONS } from '../data/promotions';
import { Badge } from '../components/ui/Misc';
import { ButtonLink } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { useAccount } from '../store/account';

export default function Promociones() {
  const account = useAccount((s) => s.account);
  return (
    <div className="container-page max-w-5xl py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Promociones</h1>
      <p className="mt-1 max-w-2xl text-muted">Todas se aplican desde el paso «Boletos» (o «Alimentos») de tu compra. Ahí verás si aplican a la función que elegiste y cuánto ahorras antes de pagar.</p>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {PROMOTIONS.map((p) => (
          <li key={p.id} className="surface flex flex-col p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Icon name="tag" className="text-gold-400" />
              <h2 className="text-lg font-bold">{p.name}</h2>
              <Badge tone={p.requiresAccount && !account ? 'club' : 'ok'}>{p.requiresAccount && !account ? 'Requiere cuenta' : 'Disponible'}</Badge>
              {p.requiresCode && <Badge>Requiere código</Badge>}
            </div>
            <p className="mt-2 text-sm text-fg/90">{p.description}</p>
            <dl className="mt-3 space-y-1 text-sm">
              <div><dt className="inline text-subtle">Vigencia: </dt><dd className="inline">{p.validity}</dd></div>
              <div><dt className="inline text-subtle">Aplica en: </dt><dd className="inline">{p.kind === 'tickets' ? 'Boletos de Admisión General' : 'Alimentos (Combos)'}</dd></div>
            </dl>
            <ul className="mt-3 flex-1 list-disc space-y-0.5 pl-5 text-xs text-muted">{p.restrictions.map((r) => <li key={r}>{r}</li>)}</ul>
            <ButtonLink to="/cartelera" variant="secondary" size="sm" className="mt-4 self-start" iconRight="arrow-right">Usar en una compra</ButtonLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
