import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/Button';
import { useUi } from '../../store/ui';
import { useAccount } from '../../store/account';
import { useCheckout } from '../../store/checkout';
import { usePreferences } from '../../store/preferences';
import { getCinema } from '../../data/cinemas';
import { getMovie } from '../../data/movies';
import { cn } from '../../lib/format';
import { Dialog } from '../ui/Dialog';
import { InstallButton } from '../pwa/Pwa';

export const NAV = [
  { to: '/cartelera', label: 'Cartelera', icon: 'film' },
  { to: '/horarios', label: 'Horarios', icon: 'clock' },
  { to: '/peliculas', label: 'Películas', icon: 'star', wide: true },
  { to: '/alimentos', label: 'Alimentos', icon: 'popcorn' },
  { to: '/club', label: 'Club Cinépolis', icon: 'sparkles' },
  { to: '/promociones', label: 'Promociones', icon: 'tag', wide: true },
] as const;
/** Entradas que sólo caben en la barra en pantallas anchas (xl); entre lg y xl pasan al menú «Más». */
const isWide = (i: (typeof NAV)[number]) => 'wide' in i && i.wide;
export const MORE = [
  { to: '/especiales', label: 'Especiales', icon: 'globe' },
  { to: '/coleccionables', label: 'Coleccionables', icon: 'gift' },
  { to: '/mis-boletos', label: 'Mis boletos', icon: 'ticket' },
  { to: '/ayuda', label: 'Ayuda', icon: 'help' },
] as const;

function MoreMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-white">
        Más <Icon name="chevron-down" size={16} />
      </button>
      {open && (
        <ul className="absolute right-0 z-50 mt-1 w-52 animate-fade-in rounded-2xl border border-line bg-ink-850 p-1.5 shadow-[var(--shadow-pop)]">
          {[...NAV.filter(isWide), ...MORE].map((i) => (
            <li key={i.to} className={cn(NAV.some((n) => n.to === i.to) && 'xl:hidden')}>
              <NavLink to={i.to} className={({ isActive }) => cn('flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold', isActive ? 'bg-brand-500/15 text-brand-300' : 'text-muted hover:bg-ink-800 hover:text-white')}>
                <Icon name={i.icon} size={18} /> {i.label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Acceso para retomar una compra en curso desde cualquier pantalla (heurística 6). */
function ResumeCart() {
  const showtime = useCheckout((s) => s.showtime);
  const loc = useLocation();
  if (!showtime || loc.pathname.startsWith('/comprar') || loc.pathname.startsWith('/orden')) return null;
  const m = getMovie(showtime.movieId);
  return (
    <Link to="/comprar" className="hidden items-center gap-2 rounded-xl border border-brand-500/50 bg-brand-500/10 px-3 py-2 text-sm font-semibold text-brand-300 hover:bg-brand-500/20 2xl:flex" title="Retomar compra en curso">
      <Icon name="cart" size={18} />
      <span className="max-w-36 truncate">Retomar: {m?.title}</span>
    </Link>
  );
}

export function Header() {
  const { setSearch, setMenu, menuOpen, openCinemaPicker } = useUi();
  const account = useAccount((s) => s.account);
  const cinema = getCinema(usePreferences((s) => s.cinemaId));
  const showtime = useCheckout((s) => s.showtime);
  const nav = useNavigate();
  const loc = useLocation();
  useEffect(() => setMenu(false), [loc.pathname, setMenu]);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line/70 bg-ink-950/90 pt-[var(--sat)] backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-2 lg:gap-4">
        <IconButton icon="menu" label="Abrir menú" className="-ml-2 lg:hidden" onClick={() => setMenu(true)} />
        <Link to="/" aria-label="Cinépolis, ir al inicio" className="mr-1 shrink-0 rounded-lg"><Logo /></Link>

        <nav aria-label="Principal" className="hidden min-w-0 flex-1 items-center gap-0.5 lg:flex">
          {NAV.map((i) => (
            <NavLink key={i.to} to={i.to} className={({ isActive }) => cn('rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors', isWide(i) && 'hidden xl:block', isActive ? 'bg-ink-800 text-white' : 'text-muted hover:text-white')}>
              {i.label}
            </NavLink>
          ))}
          <MoreMenu />
        </nav>

        <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
          <button type="button" onClick={() => openCinemaPicker()} className="hidden max-w-40 min-w-0 shrink items-center gap-1.5 overflow-hidden xl:max-w-48 rounded-xl px-2.5 py-2 text-sm text-muted hover:bg-ink-800 hover:text-white sm:flex" title="Cambiar cine">
            <Icon name="pin" size={18} className="shrink-0 text-brand-300" />
            <span className="truncate font-semibold">{cinema ? cinema.name : 'Elige tu cine'}</span>
          </button>
          <ResumeCart />
          <IconButton icon="search" label="Buscar películas o cines" onClick={() => setSearch(true)} />
          {showtime && !loc.pathname.startsWith('/comprar') && (
            <IconButton icon="cart" label="Retomar compra en curso" className="relative text-brand-300 2xl:hidden" onClick={() => nav('/comprar')} />
          )}
          <Link to="/club" className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-semibold text-muted hover:bg-ink-800 hover:text-white" aria-label={account ? `Mi cuenta: ${account.name}` : 'Iniciar sesión o crear cuenta'}>
            <span className={cn('grid h-8 w-8 place-items-center rounded-full', account ? 'bg-club-500 text-white' : 'bg-ink-800')}>
              {account ? account.name.charAt(0).toUpperCase() : <Icon name="user" size={18} />}
            </span>
            <span className="hidden xl:inline">{account ? account.name.split(' ')[0] : 'Iniciar sesión'}</span>
          </Link>
        </div>
      </div>

      {/* Menú móvil */}
      <Dialog open={menuOpen} onClose={() => setMenu(false)} title="Menú">
        <button type="button" onClick={() => openCinemaPicker()} className="mb-3 flex w-full items-center gap-3 rounded-2xl border border-line bg-ink-850 p-3 text-left">
          <Icon name="pin" className="text-brand-300" />
          <span className="flex-1"><span className="block text-xs text-subtle">Tu cine</span><span className="font-semibold">{cinema ? cinema.name : 'Elige tu cine'}</span></span>
          <span className="text-sm font-semibold text-brand-300">Cambiar</span>
        </button>
        <nav aria-label="Menú móvil">
          <ul className="grid grid-cols-2 gap-2">
            {[...NAV, ...MORE].map((i) => (
              <li key={i.to}>
                <NavLink to={i.to} className={({ isActive }) => cn('flex h-full items-center gap-2.5 rounded-2xl border px-3 py-3.5 text-sm font-semibold', isActive ? 'border-brand-500 bg-brand-500/10 text-white' : 'border-line bg-ink-850 text-muted')}>
                  <Icon name={i.icon} size={18} className="text-brand-300" /> {i.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <InstallButton className="mt-4 w-full" />
      </Dialog>
    </header>
  );
}
