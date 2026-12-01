import { lazy, Suspense } from 'react';
import { createBrowserRouter, createHashRouter, Navigate, RouterProvider, useRouteError } from 'react-router-dom';
import { AppChrome } from './components/layout/Chrome';
import Home from './pages/Home';
import { Skeleton } from './components/ui/Misc';

const Cartelera = lazy(() => import('./pages/Cartelera'));
const Peliculas = lazy(() => import('./pages/Peliculas'));
const Horarios = lazy(() => import('./pages/Horarios'));
const MovieDetail = lazy(() => import('./pages/MovieDetail'));
const CheckoutLayout = lazy(() => import('./pages/checkout/CheckoutLayout'));
const StepPelicula = lazy(() => import('./pages/checkout/StepPelicula'));
const StepFuncion = lazy(() => import('./pages/checkout/StepFuncion'));
const StepBoletos = lazy(() => import('./pages/checkout/StepBoletos'));
const StepAsientos = lazy(() => import('./pages/checkout/StepAsientos'));
const StepAlimentos = lazy(() => import('./pages/checkout/StepAlimentos'));
const StepRevision = lazy(() => import('./pages/checkout/StepRevision'));
const StepPago = lazy(() => import('./pages/checkout/StepPago'));
const Confirmacion = lazy(() => import('./pages/Confirmacion'));
const MisBoletos = lazy(() => import('./pages/MisBoletos'));
const Alimentos = lazy(() => import('./pages/Alimentos'));
const Club = lazy(() => import('./pages/Club'));
const Promociones = lazy(() => import('./pages/Promociones'));
const Especiales = lazy(() => import('./pages/Especiales'));
const Coleccionables = lazy(() => import('./pages/Coleccionables'));
const Ayuda = lazy(() => import('./pages/Ayuda'));
const NotFound = lazy(() => import('./pages/NotFound'));

function PageFallback() {
  return (
    <div className="container-page space-y-4 py-8" aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-24" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[2/3]" />)}</div>
    </div>
  );
}

const HOME_HREF = import.meta.env.VITE_SINGLE_FILE ? '#/' : import.meta.env.BASE_URL;

function RouteError() {
  const err = useRouteError() as Error | undefined;
  return (
    <div className="container-page py-16 text-center">
      <h1 className="text-2xl font-extrabold">Algo salió mal en esta pantalla</h1>
      <p className="mx-auto mt-2 max-w-md text-muted">Tu compra en curso se guardó. Vuelve a intentarlo; si el problema continúa, regresa al inicio.</p>
      {err?.message && <p className="mt-2 text-xs text-subtle">Detalle técnico: {err.message}</p>}
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" className="rounded-xl bg-brand-500 px-5 py-3 font-semibold text-white" onClick={() => window.location.reload()}>Reintentar</button>
        <a href={HOME_HREF} className="rounded-xl border border-line-strong px-5 py-3 font-semibold">Ir al inicio</a>
      </div>
    </div>
  );
}

const s = (el: React.ReactNode) => <Suspense fallback={<PageFallback />}>{el}</Suspense>;

/** En la versión de un solo archivo se usa enrutamiento por hash para abrirla sin servidor. */
const createRouter = import.meta.env.VITE_SINGLE_FILE ? createHashRouter : createBrowserRouter;

const router = createRouter([
  {
    element: <AppChrome />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Home /> },
      { path: 'cartelera', element: s(<Cartelera />) },
      { path: 'peliculas', element: s(<Peliculas />) },
      { path: 'horarios', element: s(<Horarios />) },
      { path: 'pelicula/:id', element: s(<MovieDetail />) },
      {
        path: 'comprar',
        element: s(<CheckoutLayout />),
        children: [
          { path: 'pelicula', element: s(<StepPelicula />) },
          { path: 'funcion', element: s(<StepFuncion />) },
          { path: 'boletos', element: s(<StepBoletos />) },
          { path: 'asientos', element: s(<StepAsientos />) },
          { path: 'alimentos', element: s(<StepAlimentos />) },
          { path: 'revision', element: s(<StepRevision />) },
          { path: 'pago', element: s(<StepPago />) },
          { path: '*', element: <Navigate to="/comprar" replace /> },
        ],
      },
      { path: 'orden/:id', element: s(<Confirmacion />) },
      { path: 'mis-boletos', element: s(<MisBoletos />) },
      { path: 'alimentos', element: s(<Alimentos />) },
      { path: 'club', element: s(<Club />) },
      { path: 'promociones', element: s(<Promociones />) },
      { path: 'especiales', element: s(<Especiales />) },
      { path: 'coleccionables', element: s(<Coleccionables />) },
      { path: 'ayuda', element: s(<Ayuda />) },
      { path: '*', element: s(<NotFound />) },
    ],
  },
], import.meta.env.VITE_SINGLE_FILE ? {} : { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });

export default function App() {
  return <RouterProvider router={router} />;
}
