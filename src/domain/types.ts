/** Modelos de datos del dominio. Diseñados para mapearse 1:1 con una API real. */

export type Rating = 'AA' | 'A' | 'B' | 'B15' | 'C' | 'D' | 'PENDIENTE';
export type Language = 'ESP' | 'SUB' | 'ORIG';
export type Format = '2D' | '3D' | '4DX' | 'IMAX' | 'MACRO_XE' | 'SCREENX';
export type RoomType = 'TRADICIONAL' | 'VIP' | 'JUNIOR';
export type MovieStatus = 'now' | 'soon' | 'special';

export interface Movie {
  id: string;
  title: string;
  originalTitle?: string;
  synopsis: string;
  tagline: string;
  genres: string[];
  durationMin: number;
  rating: Rating;
  languages: Language[];
  formats: Format[];
  status: MovieStatus;
  /** ISO yyyy-mm-dd */
  releaseDate: string;
  /** Etiqueta del evento o ciclo (sólo status = special). */
  eventLabel?: string;
  director: string;
  cast: string[];
  featured?: boolean;
  /** Paleta del póster generado (no se usan imágenes con derechos). */
  art: { from: string; to: string; accent: string; motif: PosterMotif };
}

export type PosterMotif = 'rings' | 'mountains' | 'grid' | 'sun' | 'waves' | 'stars' | 'bars' | 'orbit';

export interface Cinema {
  id: string;
  name: string;
  city: string;
  state: string;
  address: string;
  lat: number;
  lng: number;
  roomTypes: RoomType[];
  formats: Format[];
}

export type ShowtimeStatus = 'available' | 'soldout' | 'cancelled';

export interface Showtime {
  id: string;
  movieId: string;
  cinemaId: string;
  /** ISO con zona local. */
  startsAt: string;
  language: Language;
  format: Format;
  roomType: RoomType;
  room: number;
  status: ShowtimeStatus;
  statusReason?: string;
  seatsTotal: number;
  seatsAvailable: number;
}

export type TicketTypeId = 'general' | 'ninos' | 'senior';

export interface TicketType {
  id: TicketTypeId;
  label: string;
  description: string;
  price: number;
}

export type SeatKind = 'standard' | 'wheelchair' | 'companion';
export type SeatState = 'available' | 'occupied';

export interface Seat {
  id: string; // p. ej. "D6"
  row: string;
  number: number;
  kind: SeatKind;
  state: SeatState;
  /** Columna visual (permite pasillos). */
  col: number;
}

export interface SeatMap {
  showtimeId: string;
  rows: string[];
  columns: number;
  seats: Seat[];
}

export type FoodCategory = 'combos' | 'palomitas' | 'bebidas' | 'snacks' | 'dulces' | 'compartir' | 'helados';

export interface FoodVariant {
  id: string;
  label: string;
  price: number;
}

export interface FoodProduct {
  id: string;
  name: string;
  description: string;
  category: FoodCategory;
  variants: FoodVariant[];
  emoji: string;
  tint: string;
  soldOut?: boolean;
  badge?: string;
}

export type PromoKind = 'tickets' | 'food';

export interface Promotion {
  id: string;
  name: string;
  short: string;
  description: string;
  validity: string;
  restrictions: string[];
  kind: PromoKind;
  requiresAccount: boolean;
  requiresCode: boolean;
  /** Sólo se valida al pagar (p. ej. tarjeta participante). */
  requiresCardBrand?: 'mastercard';
}

export interface Account {
  name: string;
  email: string;
  points: number;
  level: 'Club' | 'Fan' | 'Fanático';
  birthMonth: number; // 1-12
}

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'desconocida';
