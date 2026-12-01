import { cardBrand, digitsOnly, luhn, TEST_CARDS } from '../lib/card';
import { useDemoSettings } from './demoSettings';
import { ApiError } from './api';

/**
 * PASARELA DE PRUEBA. No procesa cobros reales ni envía datos de tarjeta a ningún lado.
 * Sólo acepta las tarjetas de prueba documentadas. Es idempotente: reintentar con la
 * misma llave nunca genera un segundo cargo.
 */
const results = new Map<string, Promise<{ authorization: string }>>();

export function chargeSandbox(params: { idempotencyKey: string; amount: number; cardNumber: string }): Promise<{ authorization: string }> {
  const existing = results.get(params.idempotencyKey);
  if (existing) return existing;
  const p = (async () => {
    const settings = useDemoSettings.getState();
    await new Promise((r) => setTimeout(r, settings.latency === 'lenta' ? 3200 : settings.latency === 'rapida' ? 150 : 1300));
    if (settings.failNextRequest) {
      settings.set({ failNextRequest: false });
      throw new ApiError('network', 'Se perdió la conexión mientras procesábamos el pago.');
    }
    const digits = digitsOnly(params.cardNumber);
    if (!luhn(digits)) throw new ApiError('invalid', 'El número de tarjeta no es válido.');
    const known = TEST_CARDS.find((c) => digitsOnly(c.number) === digits);
    if (!known) {
      throw new ApiError('invalid', 'Esta demostración sólo acepta tarjetas de prueba. No captures datos de una tarjeta real.');
    }
    if (settings.forcePaymentDecline || digits === '4000000000000002') {
      settings.set({ forcePaymentDecline: false });
      throw new ApiError('declined', 'El banco rechazó el pago por fondos insuficientes.');
    }
    return { authorization: `SBX-${cardBrand(digits).slice(0, 2).toUpperCase()}${Date.now().toString(36).toUpperCase()}` };
  })();
  results.set(params.idempotencyKey, p);
  // Si falla, se permite reintentar con la misma llave.
  p.catch(() => results.delete(params.idempotencyKey));
  return p;
}
