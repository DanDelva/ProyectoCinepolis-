import type { Format, Language, Rating, RoomType } from '../domain/types';

/** Explicación de cada abreviatura (Obs. 3 del análisis: «TBC», «HCF» sin explicar). */
export const RATINGS: Record<Rating, { label: string; short: string; description: string; color: string; minAge: number }> = {
  AA: { label: 'AA', short: 'Infantil', description: 'Comprensible para menores de 7 años.', color: '#16a34a', minAge: 0 },
  A: { label: 'A', short: 'Todo público', description: 'Para todo público.', color: '#22c55e', minAge: 0 },
  B: { label: 'B', short: '12 años en adelante', description: 'Para adolescentes de 12 años en adelante.', color: '#eab308', minAge: 12 },
  B15: { label: 'B15', short: '15 años en adelante', description: 'No recomendada para menores de 15 años.', color: '#f97316', minAge: 15 },
  C: { label: 'C', short: 'Sólo adultos (18+)', description: 'Para mayores de 18 años. Se puede pedir identificación.', color: '#ef4444', minAge: 18 },
  D: { label: 'D', short: 'Adultos, contenido explícito', description: 'Exclusiva para adultos.', color: '#991b1b', minAge: 18 },
  PENDIENTE: { label: 'Por definir', short: 'Clasificación por definir', description: 'La autoridad (RTC) aún no publica la clasificación de esta película.', color: '#64748b', minAge: 0 },
};

export const LANGUAGES: Record<Language, { label: string; description: string }> = {
  ESP: { label: 'Español', description: 'Doblada al español.' },
  SUB: { label: 'Subtitulada', description: 'Idioma original con subtítulos en español.' },
  ORIG: { label: 'Idioma original', description: 'En su idioma original, sin subtítulos.' },
};

export const FORMATS: Record<Format, { label: string; description: string }> = {
  '2D': { label: '2D', description: 'Proyección digital tradicional.' },
  '3D': { label: '3D', description: 'Imagen en tercera dimensión; se entregan lentes en la sala.' },
  '4DX': { label: '4DX', description: 'Butacas con movimiento y efectos de viento, agua y aroma.' },
  IMAX: { label: 'IMAX', description: 'Pantalla gigante con imagen y sonido de alta precisión.' },
  MACRO_XE: { label: 'Macro XE', description: 'Pantalla de gran formato con sonido envolvente.' },
  SCREENX: { label: 'ScreenX', description: 'Imagen panorámica de 270° proyectada en las paredes laterales.' },
};

export const ROOM_TYPES: Record<RoomType, { label: string; description: string }> = {
  TRADICIONAL: { label: 'Tradicional', description: 'Sala estándar.' },
  VIP: { label: 'VIP', description: 'Butacas reclinables y servicio de alimentos a tu asiento.' },
  JUNIOR: { label: 'Junior', description: 'Sala con área de juegos para niñas y niños.' },
};
