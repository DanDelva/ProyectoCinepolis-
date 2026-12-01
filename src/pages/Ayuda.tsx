import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FORMATS, LANGUAGES, RATINGS, ROOM_TYPES } from '../data/glossary';
import type { Format, Language, Rating, RoomType } from '../domain/types';
import { RatingBadge } from '../components/movies/Badges';
import { SERVICE_FEE_PER_TICKET } from '../domain/pricing';
import { money } from '../lib/format';
import { HOLD_MINUTES } from '../services/api';
import { Icon } from '../components/ui/Icon';

const FAQ: { q: string; a: string; id?: string }[] = [
  { q: '¿Necesito una cuenta para comprar?', a: 'No. Puedes comprar como invitado; sólo te pedimos nombre y correo para enviarte tu boleto. Con cuenta Club Cinépolis acumulas puntos y usas promociones para socios.' },
  { q: '¿Qué es el cargo por servicio?', a: `Es un cargo de ${money(SERVICE_FEE_PER_TICKET)} por boleto por la compra en línea. Lo mostramos desde que eliges tus boletos y está incluido en el total que ves en cada paso. No hay costos adicionales al final.`, id: 'pagos' },
  { q: '¿Por qué no aparece una función que ya empezó?', a: 'La venta en línea cierra a la hora de inicio. Ocultamos esas funciones para que no pierdas tiempo y te sugerimos otros horarios del mismo día o de cines cercanos.' },
  { q: '¿Cuánto tiempo se apartan mis asientos?', a: `Al confirmarlos, se apartan ${HOLD_MINUTES} minutos. Verás un contador. Si se acaba el tiempo, conservamos tus boletos y alimentos y podrás volver a elegir asientos.` },
  { q: '¿Qué pasa si alguien toma mi asiento?', a: 'Te avisamos cuál asiento ya no está disponible, lo marcamos en el mapa y conservamos el resto de tu selección para que sólo elijas uno nuevo.' },
  { q: '¿Qué es un Folio o un Cinepass?', a: 'Son códigos prepagados que cubren boletos de Admisión General. Los capturas en el paso «Boletos», dentro de «Promociones, Cinepass y Folios». Cada código cubre un boleto.' },
  { q: '¿Puedo usar dos promociones?', a: 'Puedes usar una promoción de boletos y una de alimentos por compra. Si eliges otra promoción de boletos, reemplaza a la anterior y te lo indicamos.' },
  { q: '¿Cómo funciona Mastercard 2x1?', a: 'Aplícala en el paso «Boletos». Al pagar, validamos que tu tarjeta sea Mastercard; si no lo es, te avisamos antes de cobrar para que cambies de tarjeta o quites la promoción.' },
];

export default function Ayuda() {
  const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }); }, [hash]);
  return (
    <div className="container-page max-w-4xl py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Ayuda</h1>
      <p className="mt-1 text-muted">Respuestas breves a las dudas más comunes al comprar.</p>

      <section className="mt-8" aria-labelledby="faq"><h2 id="faq" className="text-xl font-bold">Preguntas frecuentes</h2>
        <div className="mt-4 space-y-2">
          {FAQ.map((f) => (
            <details key={f.q} id={f.id} className="surface group p-4 open:border-brand-500/50">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">{f.q}<Icon name="chevron-down" className="shrink-0 text-subtle transition-transform group-open:rotate-180" /></summary>
              <p className="mt-2 text-sm text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="glosario" className="mt-10 scroll-mt-24" aria-labelledby="glo"><h2 id="glo" className="text-xl font-bold">Clasificaciones, formatos e idiomas</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="surface p-5"><h3 className="font-bold">Clasificaciones</h3><ul className="mt-3 space-y-2 text-sm">{(Object.keys(RATINGS) as Rating[]).map((r) => <li key={r} className="flex gap-3"><RatingBadge rating={r} /><span><strong>{RATINGS[r].short}.</strong> <span className="text-muted">{RATINGS[r].description}</span></span></li>)}</ul></div>
          <div className="surface p-5"><h3 className="font-bold">Formatos</h3><ul className="mt-3 space-y-2 text-sm">{(Object.keys(FORMATS) as Format[]).map((f) => <li key={f}><strong>{FORMATS[f].label}:</strong> <span className="text-muted">{FORMATS[f].description}</span></li>)}</ul></div>
          <div className="surface p-5"><h3 className="font-bold">Idiomas</h3><ul className="mt-3 space-y-2 text-sm">{(Object.keys(LANGUAGES) as Language[]).map((l) => <li key={l}><strong>{LANGUAGES[l].label}:</strong> <span className="text-muted">{LANGUAGES[l].description}</span></li>)}</ul></div>
          <div className="surface p-5"><h3 className="font-bold">Tipos de sala</h3><ul className="mt-3 space-y-2 text-sm">{(Object.keys(ROOM_TYPES) as RoomType[]).map((r) => <li key={r}><strong>{ROOM_TYPES[r].label}:</strong> <span className="text-muted">{ROOM_TYPES[r].description}</span></li>)}</ul></div>
        </div>
      </section>

      <section id="proyecto" className="mt-10 scroll-mt-24" aria-labelledby="proy"><h2 id="proy" className="text-xl font-bold">Acerca de este proyecto</h2>
        <div className="surface mt-4 space-y-3 p-5 text-sm text-muted">
          <p>Este sitio es un rediseño académico (Ingeniería de Usabilidad, UVP) basado en el análisis de sistema y la auditoría heurística de cinepolis.com/mx. No está afiliado a la marca.</p>
          <p>Toda la información de cartelera, cines, horarios, precios, asientos y pagos es de <strong className="text-fg">demostración</strong>. La capa de datos está preparada para conectarse a una API real sin cambiar la interfaz.</p>
          <p>Ningún pago es real: la pasarela es un entorno de prueba que sólo acepta tarjetas de prueba.</p>
        </div>
      </section>
    </div>
  );
}
