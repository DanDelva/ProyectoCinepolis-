import { useNavigate } from 'react-router-dom';
import { useOrder } from '../../hooks/useOrder';
import { FoodMenu } from '../../components/checkout/FoodMenu';
import { PromotionsPanel } from '../../components/checkout/PromotionsPanel';
import { useFlowAction } from '../../components/checkout/FlowAction';
import { Button } from '../../components/ui/Button';
import { money } from '../../lib/format';

/** Paso 5. Opcional: se puede omitir con un toque y nunca bloquea la compra. */
export default function StepAlimentos() {
  const nav = useNavigate();
  const { checkout: c, totals } = useOrder();
  const has = totals.foodLines.length > 0;
  const next = () => { c.setFoodDone(true); nav('/comprar/revision'); };
  const skip = () => {
    c.setFoodDone(true);
    nav('/comprar/revision');
  };

  useFlowAction({
    label: has ? `Continuar con alimentos (${money(totals.foodSubtotal)})` : 'Continuar sin alimentos',
    onClick: next,
  });

  return (
    <section aria-labelledby="h-al" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="h-al" className="text-2xl font-extrabold tracking-tight">¿Algo para la función?</h1>
          <p className="mt-1 text-sm text-muted">Es opcional. Recoge tu pedido en dulcería mostrando tu código de compra.</p>
        </div>
        <Button variant="secondary" onClick={skip} iconRight="arrow-right">{has ? 'Ir a revisión' : 'Omitir alimentos'}</Button>
      </div>
      <PromotionsPanel kind="food" />
      <FoodMenu />
    </section>
  );
}
