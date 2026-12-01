/**
 * Reloj único de la aplicación. Toda decisión de disponibilidad depende de él,
 * lo que permite pruebas deterministas (Playwright puede fijar la hora del navegador).
 */
export function now(): Date {
  return new Date();
}

export function nowMs(): number {
  return now().getTime();
}
