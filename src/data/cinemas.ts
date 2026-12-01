import type { Cinema } from '../domain/types';

/** Directorio de cines de DEMOSTRACIÓN (nombres y coordenadas aproximadas). */
export const CINEMAS: Cinema[] = [
  { id: 'parque-puebla', name: 'Parque Puebla', city: 'Puebla', state: 'Puebla', address: 'Calz. Ignacio Zaragoza 666, Col. Corredor Industrial', lat: 19.0717, lng: -98.1736, roomTypes: ['TRADICIONAL', 'JUNIOR'], formats: ['2D', '3D', '4DX', 'MACRO_XE'] },
  { id: 'angelopolis', name: 'Angelópolis', city: 'Puebla', state: 'Puebla', address: 'Blvd. del Niño Poblano 2510, Reserva Territorial Atlixcáyotl', lat: 19.0303, lng: -98.2321, roomTypes: ['TRADICIONAL'], formats: ['2D', '3D', 'IMAX', '4DX'] },
  { id: 'angelopolis-vip', name: 'Angelópolis VIP', city: 'Puebla', state: 'Puebla', address: 'Blvd. del Niño Poblano 2510, Reserva Territorial Atlixcáyotl', lat: 19.0306, lng: -98.2318, roomTypes: ['VIP'], formats: ['2D'] },
  { id: 'plaza-crystal-puebla', name: 'Plaza Crystal Puebla', city: 'Puebla', state: 'Puebla', address: 'Av. 31 Ote. 1205, Col. Ladrillera de Benítez', lat: 19.0412, lng: -98.1891, roomTypes: ['TRADICIONAL'], formats: ['2D', '3D'] },
  { id: 'plaza-dorada', name: 'Plaza Dorada', city: 'Puebla', state: 'Puebla', address: 'Blvd. Héroes del 5 de Mayo 3510, Col. Anzures', lat: 19.0475, lng: -98.2056, roomTypes: ['TRADICIONAL', 'VIP'], formats: ['2D', '3D', 'SCREENX'] },
  { id: 'cholula', name: 'San Andrés Cholula', city: 'Cholula', state: 'Puebla', address: 'Recta a Cholula 4402, San Andrés Cholula', lat: 19.0544, lng: -98.2741, roomTypes: ['TRADICIONAL'], formats: ['2D', '3D'] },
  { id: 'perisur', name: 'Perisur', city: 'Ciudad de México', state: 'CDMX', address: 'Anillo Perif. Sur 4690, Jardines del Pedregal', lat: 19.3044, lng: -99.1903, roomTypes: ['TRADICIONAL', 'VIP', 'JUNIOR'], formats: ['2D', '3D', 'IMAX', '4DX', 'MACRO_XE'] },
  { id: 'diana', name: 'Diana', city: 'Ciudad de México', state: 'CDMX', address: 'Paseo de la Reforma 423, Cuauhtémoc', lat: 19.4245, lng: -99.1717, roomTypes: ['TRADICIONAL'], formats: ['2D'] },
  { id: 'oasis-coyoacan', name: 'Oasis Coyoacán', city: 'Ciudad de México', state: 'CDMX', address: 'Av. Miguel Ángel de Quevedo 271, Coyoacán', lat: 19.3449, lng: -99.1781, roomTypes: ['TRADICIONAL', 'VIP'], formats: ['2D', '3D', '4DX'] },
  { id: 'universidad', name: 'Universidad', city: 'Ciudad de México', state: 'CDMX', address: 'Av. Universidad 1000, Santa Cruz Atoyac', lat: 19.3662, lng: -99.1682, roomTypes: ['TRADICIONAL'], formats: ['2D', '3D', 'IMAX'] },
  { id: 'samara', name: 'Samara Santa Fe', city: 'Ciudad de México', state: 'CDMX', address: 'Av. Antonio Dovalí Jaime 70, Santa Fe', lat: 19.3647, lng: -99.2658, roomTypes: ['VIP'], formats: ['2D', '4DX'] },
  { id: 'andares', name: 'Andares', city: 'Zapopan', state: 'Jalisco', address: 'Blvd. Puerta de Hierro 4965, Zapopan', lat: 20.7101, lng: -103.4121, roomTypes: ['TRADICIONAL', 'VIP'], formats: ['2D', '3D', 'IMAX', 'MACRO_XE'] },
  { id: 'galerias-gdl', name: 'Galerías Guadalajara', city: 'Zapopan', state: 'Jalisco', address: 'Av. Rafael Sanzio 150, Arcos de Guadalupe', lat: 20.6766, lng: -103.4352, roomTypes: ['TRADICIONAL'], formats: ['2D', '3D', '4DX'] },
  { id: 'fashion-drive', name: 'Fashion Drive', city: 'San Pedro Garza García', state: 'Nuevo León', address: 'Av. Lázaro Cárdenas 1000, Valle del Campestre', lat: 25.6431, lng: -100.3519, roomTypes: ['TRADICIONAL', 'VIP'], formats: ['2D', 'IMAX', 'SCREENX'] },
  { id: 'paseo-la-fe', name: 'Paseo La Fe', city: 'San Nicolás de los Garza', state: 'Nuevo León', address: 'Av. Miguel Alemán 200, San Nicolás', lat: 25.7302, lng: -100.2369, roomTypes: ['TRADICIONAL', 'JUNIOR'], formats: ['2D', '3D', '4DX'] },
  { id: 'antea', name: 'Antea Querétaro', city: 'Querétaro', state: 'Querétaro', address: 'Carretera Qro.-SLP 12401, El Salitre', lat: 20.6732, lng: -100.4347, roomTypes: ['TRADICIONAL', 'VIP'], formats: ['2D', '3D', 'IMAX'] },
  { id: 'acambaro', name: 'Acámbaro', city: 'Acámbaro', state: 'Guanajuato', address: 'Av. Hidalgo 1500, Centro', lat: 20.0306, lng: -100.7225, roomTypes: ['TRADICIONAL'], formats: ['2D'] },
  { id: 'galerias-merida', name: 'Galerías Mérida', city: 'Mérida', state: 'Yucatán', address: 'Calle 3 300, Col. Revolución', lat: 21.0221, lng: -89.5841, roomTypes: ['TRADICIONAL', 'VIP'], formats: ['2D', '3D', '4DX'] },
];

export function getCinema(id: string | null | undefined): Cinema | undefined {
  if (!id) return undefined;
  return CINEMAS.find((c) => c.id === id);
}
