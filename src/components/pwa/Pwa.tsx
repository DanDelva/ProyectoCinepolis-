import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Icon } from '../ui/Icon';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener('appinstalled', () => { deferred = null; listeners.forEach((l) => l()); });
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** Botón "Instalar app": usa el aviso nativo (Android/Chrome/Edge) o explica cómo hacerlo en iPhone. */
export function InstallButton({ className, variant = 'secondary' }: { className?: string; variant?: 'secondary' | 'ghost' }) {
  const [, force] = useState(0);
  const [help, setHelp] = useState(false);
  useEffect(() => { const l = () => force((n) => n + 1); listeners.add(l); return () => { listeners.delete(l); }; }, []);
  if (isStandalone()) return null;
  const canPrompt = !!deferred;
  const install = async () => {
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      force((n) => n + 1);
    } else setHelp(true);
  };
  return (
    <>
      <Button variant={variant} icon="download" className={className} onClick={install}>Instalar app</Button>
      <Dialog open={help} onClose={() => setHelp(false)} title="Instala Cinépolis en tu dispositivo" size="sm"
        footer={<Button block onClick={() => setHelp(false)}>Entendido</Button>}>
        {isIos() ? (
          <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
            <li>En Safari, toca el botón <strong className="text-fg">Compartir</strong> <Icon name="share" size={16} className="inline" />.</li>
            <li>Elige <strong className="text-fg">Agregar a inicio</strong>.</li>
            <li>Toca <strong className="text-fg">Agregar</strong>. La app aparecerá con su ícono.</li>
          </ol>
        ) : (
          <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
            <li>Abre el menú del navegador (⋮ o ⋯).</li>
            <li>Elige <strong className="text-fg">Instalar aplicación</strong> o <strong className="text-fg">Agregar a la pantalla principal</strong>.</li>
          </ol>
        )}
        {!canPrompt && <p className="mt-3 text-xs text-subtle">Si no ves la opción, abre el sitio desde una dirección segura (https) en Chrome, Edge o Safari.</p>}
      </Dialog>
    </>
  );
}

/** Aviso de nueva versión, aviso de "lista sin conexión" e indicador de conexión. */
export function PwaStatus() {
  const { needRefresh: [needRefresh, setNeedRefresh], offlineReady: [offlineReady, setOfflineReady], updateServiceWorker } = useRegisterSW();
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true); const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  useEffect(() => { if (offlineReady) { const t = window.setTimeout(() => setOfflineReady(false), 2500); return () => window.clearTimeout(t); } }, [offlineReady, setOfflineReady]);

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-20 z-[90] flex flex-col items-center gap-2 px-3 lg:bottom-5">
      {!online && (
        <div role="status" className="pointer-events-auto flex max-w-sm items-center gap-2 rounded-2xl border border-warn-500/50 bg-ink-800/95 px-4 py-2.5 text-sm shadow-[var(--shadow-pop)] backdrop-blur">
          <Icon name="globe" size={18} className="text-warn-400" />
          <span><strong>Sin conexión.</strong> <span className="text-muted">Puedes seguir usando la app: la demostración funciona sin internet.</span></span>
        </div>
      )}
      {offlineReady && (
        <div role="status" className="pointer-events-auto flex max-w-sm items-center gap-2 rounded-2xl border border-ok-500/50 bg-ink-800/95 px-4 py-2.5 text-sm shadow-[var(--shadow-pop)] backdrop-blur animate-fade-up">
          <Icon name="check-circle" size={18} className="text-ok-400" /> La app ya funciona sin conexión.
        </div>
      )}
      {needRefresh && (
        <div role="alert" className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl border border-brand-500/50 bg-ink-800/95 p-3 pl-4 text-sm shadow-[var(--shadow-pop)] backdrop-blur animate-fade-up">
          <span>Hay una nueva versión disponible.</span>
          <Button size="sm" onClick={() => updateServiceWorker(true)}>Actualizar</Button>
          <button type="button" aria-label="Más tarde" className="text-subtle hover:text-white" onClick={() => setNeedRefresh(false)}><Icon name="x" size={16} /></button>
        </div>
      )}
    </div>
  );
}
