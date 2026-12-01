import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { Header } from './Header';
import { Logo } from './Logo';
import { Icon, type IconName } from '../ui/Icon';
import { cn } from '../../lib/format';
import { useUi } from '../../store/ui';
import { CinemaPicker } from '../cinema/CinemaPicker';
import { SearchDialog } from './SearchDialog';
import { Toaster } from '../ui/Toaster';
import { DemoPanel } from './DemoPanel';
import { InstallButton, PwaStatus } from '../pwa/Pwa';

/** Aviso permanente pero discreto: no tapa contenido (corrige H-05) y no se confunde con publicidad. */
function DemoStrip() {
  const open = useUi((s) => s.setDemoPanel);
  return (
    <div className="no-print border-b border-line/60 bg-ink-900 text-[0.74rem] text-muted">
      <div className="container-page flex min-h-8 flex-wrap items-center justify-center gap-x-2 py-1 text-center">
        <span className="font-semibold text-gold-400">Demostración</span>
        <span className="hidden sm:inline">· Datos, precios y pagos simulados. No se realizan cobros reales.</span>
        <span className="sm:hidden">· Pagos simulados, sin cobros reales.</span>
        <button type="button" onClick={() => open(true)} className="font-semibold text-brand-300 underline-offset-2 hover:underline"><span className="hidden sm:inline">Herramientas de prueba</span><span className="sm:hidden">Pruebas</span></button>
      </div>
    </div>
  );
}

const TABS: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Inicio', icon: 'home', end: true },
  { to: '/cartelera', label: 'Cartelera', icon: 'film' },
  { to: '/horarios', label: 'Horarios', icon: 'clock' },
  { to: '/alimentos', label: 'Alimentos', icon: 'popcorn' },
  { to: '/mis-boletos', label: 'Boletos', icon: 'ticket' },
];

function BottomNav() {
  return (
    <nav aria-label="Navegación inferior" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map((t) => (
          <li key={t.to}>
            <NavLink to={t.to} end={t.end} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 py-2 text-[0.68rem] font-semibold transition-colors', isActive ? 'text-brand-300' : 'text-subtle')}>
              <Icon name={t.icon} size={22} /> {t.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Footer() {
  const openDemo = useUi((s) => s.setDemoPanel);
  const cols: { title: string; links: [string, string][] }[] = [
    { title: 'Explora', links: [['Cartelera', '/cartelera'], ['Horarios', '/horarios'], ['Películas', '/peliculas'], ['Especiales', '/especiales'], ['Coleccionables', '/coleccionables']] },
    { title: 'Tu compra', links: [['Mis boletos', '/mis-boletos'], ['Alimentos', '/alimentos'], ['Promociones', '/promociones'], ['Club Cinépolis', '/club']] },
    { title: 'Ayuda', links: [['Preguntas frecuentes', '/ayuda'], ['Clasificaciones y formatos', '/ayuda#glosario'], ['Cargos y pagos', '/ayuda#pagos'], ['Acerca de este proyecto', '/ayuda#proyecto']] },
  ];
  return (
    <footer className="no-print mt-16 border-t border-line bg-ink-900/60 pb-24 lg:pb-0">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">Rediseño UX/UI del sitio de Cinépolis México. Proyecto académico de Ingeniería de Usabilidad (UVP).</p>
          <button type="button" onClick={() => openDemo(true)} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-brand-300 hover:underline"><Icon name="sliders" size={16} /> Herramientas de prueba</button>
          <div className="mt-4"><InstallButton /></div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h2 className="text-sm font-bold">{c.title}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map(([label, to]) => <li key={to}><Link className="text-muted hover:text-white" to={to}>{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="container-page py-4 text-xs text-subtle">Prototipo sin afiliación oficial. Cartelera, cines, horarios, precios y pagos son datos de demostración; ninguna compra genera cargos ni boletos válidos.</p>
      </div>
    </footer>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); }, [pathname]);
  return null;
}

export function AppChrome() {
  const { pathname } = useLocation();
  const inFlow = pathname.startsWith('/comprar');
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:rounded-xl focus:bg-brand-500 focus:px-4 focus:py-2 focus:font-semibold">Saltar al contenido</a>
      <ScrollToTop />
      <DemoStrip />
      <Header />
      <main id="contenido" className={cn('min-h-[60dvh]', !inFlow && 'pb-20 lg:pb-0')}>
        <Outlet />
      </main>
      {!inFlow && <Footer />}
      {!inFlow && <BottomNav />}
      <CinemaPicker />
      <SearchDialog />
      <DemoPanel />
      <Toaster />
      {!import.meta.env.VITE_SINGLE_FILE && <PwaStatus />}
    </>
  );
}
