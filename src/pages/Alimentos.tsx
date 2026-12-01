import { FoodMenu } from '../components/checkout/FoodMenu';
import { useOrder } from '../hooks/useOrder';
import { Button, ButtonLink } from '../components/ui/Button';
import { Notice } from '../components/ui/Misc';
import { money, plural } from '../lib/format';
import { useNavigate } from 'react-router-dom';

/** Dulcería fuera del flujo: los productos se guardan en el carrito y acompañan la compra. */
export default function Alimentos() {
  const { checkout: c, totals, movie } = useOrder();
  const nav = useNavigate();
  const items = totals.foodLines.reduce((s, l) => s + l.qty, 0);
  return (
    <div className="container-page py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Alimentos</h1>
      <p className="mt-1 text-muted">Precios de demostración. Lo que agregues se guarda en tu carrito y se recoge en dulcería con tu código de compra.</p>
      {c.showtime && movie ? (
        <Notice tone="info" className="mt-4" title={`Se agregarán a tu compra de «${movie.title}»`} action={<ButtonLink size="sm" to="/comprar">Retomar compra</ButtonLink>} />
      ) : (
        <Notice tone="info" className="mt-4" title="Para recoger alimentos necesitas una función">Puedes elegirlos ahora; los conservaremos cuando compres tus boletos.</Notice>
      )}
      <div className="mt-6 pb-24"><FoodMenu /></div>
      {items > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-ink-950/95 px-4 py-3 backdrop-blur lg:bottom-0">
          <div className="container-page flex items-center justify-between gap-3 !px-0">
            <p className="text-sm"><strong>{plural(items, 'producto')}</strong> · {money(totals.foodSubtotal)}</p>
            <Button onClick={() => nav(c.showtime ? '/comprar/alimentos' : '/cartelera')} iconRight="arrow-right">{c.showtime ? 'Continuar compra' : 'Elegir película'}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
