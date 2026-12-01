import { useState } from 'react';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Misc';
import { useAccount } from '../../store/account';
import { toast } from '../../store/toasts';
import { cn } from '../../lib/format';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

/** Inicio de sesión OPCIONAL (nunca es barrera para comprar). Cuenta de demostración local. */
export function LoginDialog({ open, onClose, reason }: { open: boolean; onClose: () => void; reason?: string }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [month, setMonth] = useState('');
  const [touched, setTouched] = useState(false);
  const { signIn, register } = useAccount();

  const errors = {
    email: !EMAIL_RE.test(email.trim()) ? 'Escribe un correo válido, por ejemplo nombre@correo.com.' : null,
    password: password.length < 6 ? 'La contraseña debe tener al menos 6 caracteres.' : null,
    name: mode === 'register' && name.trim().length < 2 ? 'Escribe tu nombre.' : null,
    month: mode === 'register' && !month ? 'Elige tu mes de cumpleaños para recibir tu 2x1.' : null,
  };
  const valid = !Object.values(errors).some(Boolean);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    if (mode === 'login') signIn(email.trim());
    else register({ name: name.trim(), email: email.trim(), birthMonth: Number(month) });
    toast({ tone: 'success', title: mode === 'login' ? 'Sesión iniciada' : 'Cuenta creada', body: 'Ya puedes ver y aplicar tus beneficios.' });
    setPassword('');
    onClose();
  };

  const err = (k: keyof typeof errors) => (touched && errors[k] ? <p id={`e-${k}`} className="mt-1 text-xs font-semibold text-bad-400">{errors[k]}</p> : null);

  return (
    <Dialog open={open} onClose={onClose} title={mode === 'login' ? 'Inicia sesión en Club Cinépolis' : 'Crea tu cuenta Club Cinépolis'} description={reason ?? 'Es opcional: puedes seguir comprando como invitado.'} size="sm">
      <div className="mb-4 grid grid-cols-2 rounded-xl border border-line bg-ink-950/50 p-1" role="tablist" aria-label="Tipo de acceso">
        {(['login', 'register'] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setTouched(false); }} className={cn('rounded-lg py-2 text-sm font-semibold', mode === m ? 'bg-ink-700 text-white' : 'text-muted')}>
            {m === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </button>
        ))}
      </div>
      <Notice tone="info" className="mb-4">Cuenta de demostración: se guarda sólo en este navegador y no se conecta con Club Cinépolis real.</Notice>
      <form onSubmit={submit} noValidate className="space-y-4">
        {mode === 'register' && (
          <div>
            <label className="label" htmlFor="l-name">Nombre</label>
            <input id="l-name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={touched && !!errors.name} aria-describedby="e-name" />
            {err('name')}
          </div>
        )}
        <div>
          <label className="label" htmlFor="l-email">Correo electrónico</label>
          <input id="l-email" className="field" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={touched && !!errors.email} aria-describedby="e-email" />
          {err('email')}
        </div>
        <div>
          <label className="label" htmlFor="l-pass">Contraseña</label>
          <input id="l-pass" className="field" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={touched && !!errors.password} aria-describedby="e-password" />
          {err('password')}
        </div>
        {mode === 'register' && (
          <div>
            <label className="label" htmlFor="l-month">Mes de cumpleaños</label>
            <select id="l-month" className="field" value={month} onChange={(e) => setMonth(e.target.value)} aria-invalid={touched && !!errors.month} aria-describedby="e-month">
              <option value="">Elige un mes</option>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
            {err('month')}
          </div>
        )}
        <Button type="submit" block size="lg">{mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</Button>
        <Button variant="ghost" block onClick={onClose}>Seguir como invitado</Button>
      </form>
    </Dialog>
  );
}
