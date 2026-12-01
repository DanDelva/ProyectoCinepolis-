/** Vibración breve en dispositivos que la admiten; respeta "reducir movimiento". */
export function haptic(pattern: number | number[] = 8) {
  try {
    if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    navigator.vibrate(pattern);
  } catch { /* sin soporte */ }
}
