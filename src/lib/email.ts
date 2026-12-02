/**
 * Validación de correo con mensajes que dicen exactamente qué corregir
 * (en lugar de un genérico «correo inválido»).
 */

const LOCAL_RE = /^[A-Za-z0-9._%+-]+$/;
const LABEL_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;

/** Devuelve null si el correo es válido o un mensaje en español natural con lo que falta. */
export function emailError(raw: string): string | null {
  const v = raw.trim();
  if (!v) return 'Escribe tu correo. Ahí te enviaremos tu boleto.';
  if (/\s/.test(v)) return 'El correo no puede tener espacios.';
  const at = v.split('@').length - 1;
  if (at === 0) return 'Falta la @, por ejemplo nombre@gmail.com.';
  if (at > 1) return 'El correo sólo puede tener una @.';
  const [local, domain] = v.split('@');
  if (!local) return 'Escribe lo que va antes de la @.';
  if (local.length > 64 || v.length > 254) return 'El correo es demasiado largo.';
  if (!LOCAL_RE.test(local)) return 'Antes de la @ sólo se permiten letras sin acento, números y . _ % + -';
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return 'Revisa los puntos antes de la @: no pueden ir al inicio, al final ni juntos.';
  if (!domain) return 'Falta el dominio después de la @, por ejemplo gmail.com.';
  if (!domain.includes('.')) return 'Al dominio le falta la terminación, por ejemplo .com o .mx.';
  const labels = domain.split('.');
  if (labels.some((l) => !l) || !labels.every((l) => LABEL_RE.test(l))) return 'El dominio después de la @ no es válido. Revisa que esté bien escrito.';
  if (!/^[A-Za-z]{2,}$/.test(labels[labels.length - 1])) return 'La terminación del dominio debe tener al menos 2 letras, por ejemplo .com o .mx.';
  return null;
}

/** Errores de dedo frecuentes en dominios de correo. */
const DOMAIN_FIXES: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com', 'gmail': 'gmail.com',
  'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'homail.com': 'hotmail.com', 'hotmail': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'outloo.com': 'outlook.com', 'otulook.com': 'outlook.com', 'outlook': 'outlook.com',
  'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahoo.com.mz': 'yahoo.com.mx', 'yahoo': 'yahoo.com',
  'icloud.con': 'icloud.com', 'iclod.com': 'icloud.com', 'icoud.com': 'icloud.com',
  'live.con': 'live.com', 'prodigy.net': 'prodigy.net.mx',
};

/** Sugerencia «¿Quisiste decir…?» o null. */
export function suggestEmail(raw: string): string | null {
  const v = raw.trim();
  const i = v.lastIndexOf('@');
  if (i < 1) return null;
  const fix = DOMAIN_FIXES[v.slice(i + 1).toLowerCase()];
  return fix ? `${v.slice(0, i)}@${fix}` : null;
}
