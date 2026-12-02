import { useState } from 'react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { useAccount } from '../../store/account';
import { useOrders, type DemoOrder } from '../../store/orders';
import { pointsFor } from '../../domain/order';
import { toast } from '../../store/toasts';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

/**
 * Después de comprar como invitado: crear la cuenta en un paso, con el nombre y el correo
 * de la compra ya puestos, y sumar los puntos de esa misma compra (en el sitio oficial se pierden).
 */
export function SaveToAccount({ order }: { order: DemoOrder }) {
  const account = useAccount((s) => s.account);
  const { register, addPoints } = useAccount();
  const update = useOrders((s) => s.update);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [month, setMonth] = useState('');
  const [touched, setTouched] = useState(false);
  const pts = pointsFor(order.total);

  if (account || order.pointsEarned > 0) return null;

  const errors = {
    password: password.length < 6 ? 'La contraseña debe tener al menos 6 caracteres.' : null,
    month: !month ? 'Elige tu mes de cumpleaños para recibir tu 2x1.' : null,
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (errors.password || errors.month) return;
    register({ name: order.buyer.name, email: order.buyer.email, birthMonth: Number(month) });
    addPoints(pts);
    update(order.id, { pointsEarned: pts });
    toast({ tone: 'success', title: 'Cuenta creada', body: `Sumamos ${pts} puntos de esta compra. Tus boletos quedan en tu cuenta.` });
  };

  return (
    <section className="no-print surface mt-6 border-club-500/50 p-5" aria-labelledby="save-acc-h">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-club-500/20 text-club-400"><Icon name="sparkles" size={20} /></span>
        <div className="min-w-0 flex-1">
          <h2 id="save-acc-h" className="font-bold">Guarda tus boletos y suma {pts} puntos por esta compra</h2>
          <p className="mt-0.5 text-sm text-muted">Crea tu cuenta Club Cinépolis con una contraseña. Ya tenemos tu nombre y correo ({order.buyer.email}).</p>
        </div>
      </div>
      {!open ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => setOpen(true)}>Crear mi cuenta</Button>
          <span className="self-center text-xs text-subtle">Es opcional: tus boletos ya están confirmados.</span>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="sa-pass">Crea una contraseña</label>
            <input id="sa-pass" className="field" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={touched && !!errors.password} aria-describedby="sa-e-pass" />
            {touched && errors.password && <p id="sa-e-pass" className="mt-1 text-xs font-semibold text-bad-400">{errors.password}</p>}
          </div>
          <div>
            <label className="label" htmlFor="sa-month">Mes de cumpleaños</label>
            <select id="sa-month" className="field" value={month} onChange={(e) => setMonth(e.target.value)} aria-invalid={touched && !!errors.month} aria-describedby="sa-e-month">
              <option value="">Elige un mes</option>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
            {touched && errors.month && <p id="sa-e-month" className="mt-1 text-xs font-semibold text-bad-400">{errors.month}</p>}
          </div>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit">Crear cuenta y sumar {pts} puntos</Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>Ahora no</Button>
          </div>
          <p className="text-xs text-subtle sm:col-span-2">Cuenta de demostración: se guarda sólo en este navegador.</p>
        </form>
      )}
    </section>
  );
}
