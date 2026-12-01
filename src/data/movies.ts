import type { Movie } from '../domain/types';
import { addDays, dayKey } from '../lib/dates';
import { now } from '../lib/clock';

/**
 * Catálogo de DEMOSTRACIÓN. Los títulos son ficticios para no presentar horarios o
 * precios inventados como si fueran de películas reales. La forma de los datos
 * coincide con lo que entregaría la API de cartelera.
 */
type MovieSeed = Omit<Movie, 'releaseDate'> & { releaseOffsetDays: number };

const SEEDS: MovieSeed[] = [
  {
    id: 'ultimo-round', title: 'El Último Round', tagline: 'Nadie pelea por ti.',
    synopsis: 'Un boxeador retirado de Tepito vuelve al ring para salvar el gimnasio de su barrio. Entre golpes, deudas y una hija que no lo conoce, descubrirá que la pelea más difícil es la que se libra fuera del cuadrilátero.',
    genres: ['Drama', 'Deportes'], durationMin: 118, rating: 'B', languages: ['ESP'], formats: ['2D', 'MACRO_XE'],
    status: 'now', releaseOffsetDays: -6, director: 'Mariana Solís', cast: ['Diego Ferrer', 'Ana Lucía Ríos', 'Tomás Barrera'], featured: true,
    art: { from: '#3b0d5c', to: '#ff4d6d', accent: '#ffd166', motif: 'rings' },
  },
  {
    id: 'bosque-de-cristal', title: 'El Bosque de Cristal', tagline: 'Algunos caminos sólo se ven de noche.',
    synopsis: 'Tres hermanos se pierden en un bosque donde los árboles brillan y los animales hablan. Para volver a casa tendrán que aprender a trabajar juntos. Una aventura animada para toda la familia.',
    genres: ['Animación', 'Aventura', 'Familiar'], durationMin: 96, rating: 'AA', languages: ['ESP', 'SUB'], formats: ['2D', '3D', '4DX'],
    status: 'now', releaseOffsetDays: -13, director: 'Iván Coronado', cast: ['Voces de Lucía Paz', 'Ramiro Ortega', 'Sofía Garza'], featured: true,
    art: { from: '#06373a', to: '#2ec4b6', accent: '#cbf3f0', motif: 'mountains' },
  },
  {
    id: 'orbita-cero', title: 'Órbita Cero', tagline: 'A 400 km de casa, el silencio pesa.',
    synopsis: 'Una ingeniera mexicana queda sola en una estación espacial dañada. Con el oxígeno contado, debe reparar el sistema de navegación antes de que la órbita colapse.',
    genres: ['Ciencia ficción', 'Suspenso'], durationMin: 131, rating: 'B', languages: ['SUB', 'ESP'], formats: ['2D', 'IMAX', '4DX', 'SCREENX'],
    status: 'now', releaseOffsetDays: -3, director: 'Paulina Herrera', cast: ['Regina Montaño', 'Kenji Watanabe', 'Luis Arteaga'], featured: true,
    art: { from: '#020617', to: '#1d4ed8', accent: '#93c5fd', motif: 'orbit' },
  },
  {
    id: 'charro-de-medianoche', title: 'El Charro de Medianoche', tagline: 'La leyenda cabalga otra vez.',
    synopsis: 'En un pueblo de Zacatecas, una niña curiosa descubre que la leyenda del charro que asusta a los viajeros esconde un secreto que podría salvar a su familia. Animación mexicana con humor y corazón.',
    genres: ['Animación', 'Comedia', 'Familiar'], durationMin: 85, rating: 'A', languages: ['ESP'], formats: ['2D', '3D'],
    status: 'now', releaseOffsetDays: -20, director: 'Ricardo Arnaiz Jr.', cast: ['Voces de Eugenio Derbez Jr.', 'Ximena Lugo'],
    art: { from: '#1a0f2e', to: '#f97316', accent: '#fde68a', motif: 'stars' },
  },
  {
    id: 'linea-de-fuego', title: 'Línea de Fuego', tagline: 'Cuarenta y ocho horas. Una sola salida.',
    synopsis: 'Un negociador de rehenes tiene dos días para encontrar a un hacker que amenaza con apagar la red eléctrica de la Ciudad de México.',
    genres: ['Acción', 'Thriller'], durationMin: 112, rating: 'B15', languages: ['SUB', 'ESP'], formats: ['2D', '4DX', 'MACRO_XE'],
    status: 'now', releaseOffsetDays: -9, director: 'Gael Montes', cast: ['Bruno Salgado', 'Karla Esquivel', 'Hugo Treviño'],
    art: { from: '#1c0a00', to: '#dc2626', accent: '#fbbf24', motif: 'bars' },
  },
  {
    id: 'casa-de-los-ecos', title: 'La Casa de los Ecos', tagline: 'Lo que dices aquí, te responde.',
    synopsis: 'Una familia se muda a una vieja hacienda en Puebla. Pronto descubren que cada palabra pronunciada en la casa vuelve… pero no siempre con la misma voz.',
    genres: ['Terror'], durationMin: 104, rating: 'C', languages: ['ESP', 'SUB'], formats: ['2D'],
    status: 'now', releaseOffsetDays: -2, director: 'Fernanda Quiroz', cast: ['Itzel Romo', 'Daniel Haro', 'Celia Ibarra'],
    art: { from: '#0a0a0a', to: '#4b5563', accent: '#e5e7eb', motif: 'waves' },
  },
  {
    id: 'cocina-de-mama', title: 'La Cocina de Mamá Lupe', tagline: 'El secreto está en la receta… y en la familia.',
    synopsis: 'Cuatro hermanos que no se hablan desde hace años deben mantener a flote la fonda de su madre durante un mes. Una comedia cálida sobre la comida, el perdón y los domingos en familia.',
    genres: ['Comedia', 'Drama'], durationMin: 101, rating: 'A', languages: ['ESP'], formats: ['2D'],
    status: 'now', releaseOffsetDays: -16, director: 'Andrés Cuevas', cast: ['Leticia Calderón R.', 'Pablo Mena', 'Jimena Vela'],
    art: { from: '#3f1d0b', to: '#eab308', accent: '#fef3c7', motif: 'sun' },
  },
  {
    id: 'neon-2099', title: 'Neón 2099', tagline: 'La ciudad nunca duerme. Tú tampoco.',
    synopsis: 'En una Monterrey futurista, una mensajera en motocicleta transporta un chip que todas las corporaciones quieren. Acción y persecuciones en una ciudad bañada de luz.',
    genres: ['Ciencia ficción', 'Acción'], durationMin: 124, rating: 'B15', languages: ['SUB', 'ESP'], formats: ['2D', '3D', 'IMAX', 'SCREENX'],
    status: 'now', releaseOffsetDays: -1, director: 'Héctor Lam', cast: ['Valeria Cantú', 'Omar Ríos', 'Mei Tanaka'], featured: true,
    art: { from: '#14002e', to: '#d946ef', accent: '#22d3ee', motif: 'grid' },
  },
  {
    id: 'mareas', title: 'Mareas', tagline: 'Hay amores que vuelven como el mar.',
    synopsis: 'Dos amigos de la infancia se reencuentran en Mazatlán veinte años después, justo cuando uno de ellos está a punto de casarse.',
    genres: ['Romance', 'Drama'], durationMin: 109, rating: 'B', languages: ['ESP'], formats: ['2D'],
    status: 'now', releaseOffsetDays: -27, director: 'Camila Ortiz', cast: ['Santiago Alba', 'Renata Peña'],
    art: { from: '#082f49', to: '#38bdf8', accent: '#fde68a', motif: 'waves' },
  },
  {
    id: 'patrulla-peluda', title: 'Patrulla Peluda', tagline: 'Pequeños héroes. Grandes travesuras.',
    synopsis: 'Un grupo de perritos rescatados forma una brigada para encontrar al gato del alcalde antes del gran desfile. Diversión para los más pequeños.',
    genres: ['Animación', 'Familiar', 'Comedia'], durationMin: 88, rating: 'AA', languages: ['ESP'], formats: ['2D', '3D', '4DX'],
    status: 'now', releaseOffsetDays: -5, director: 'Lorena Díaz', cast: ['Voces de Mario Castañeda', 'Fernanda Castillo'],
    art: { from: '#1e3a8a', to: '#facc15', accent: '#ffffff', motif: 'sun' },
  },
  // ---- Próximamente ----
  {
    id: 'reino-sumergido', title: 'El Reino Sumergido', tagline: 'Bajo el agua, otra historia comienza.',
    synopsis: 'Una exploradora encuentra una ciudad maya bajo un cenote en Yucatán. Pero no está deshabitada.',
    genres: ['Aventura', 'Fantasía'], durationMin: 128, rating: 'PENDIENTE', languages: ['ESP', 'SUB'], formats: ['2D', 'IMAX', '4DX'],
    status: 'soon', releaseOffsetDays: 9, director: 'Emilio Cáceres', cast: ['Ana Sofía Kuri', 'Rodrigo Lara'],
    art: { from: '#022c22', to: '#10b981', accent: '#a7f3d0', motif: 'waves' },
  },
  {
    id: 'navidad-en-la-cuadra', title: 'Navidad en la Cuadra', tagline: 'Este año, la posada es en tu casa.',
    synopsis: 'Un vecino gruñón se ve obligado a organizar la posada más grande de la colonia. Comedia navideña para toda la familia.',
    genres: ['Comedia', 'Familiar'], durationMin: 95, rating: 'A', languages: ['ESP'], formats: ['2D'],
    status: 'soon', releaseOffsetDays: 16, director: 'Patricia Ruelas', cast: ['Joaquín Cosío Jr.', 'Lupita Sandoval'],
    art: { from: '#450a0a', to: '#16a34a', accent: '#fef08a', motif: 'stars' },
  },
  {
    id: 'codigo-sombra', title: 'Código Sombra', tagline: 'Toda red tiene una puerta trasera.',
    synopsis: 'Una analista de ciberseguridad descubre que el sistema que protege es el arma que alguien planea usar.',
    genres: ['Thriller', 'Acción'], durationMin: 117, rating: 'PENDIENTE', languages: ['SUB', 'ESP'], formats: ['2D', 'MACRO_XE'],
    status: 'soon', releaseOffsetDays: 23, director: 'Natalia Brenes', cast: ['Elena Vargas', 'Marco Llanes'],
    art: { from: '#0f172a', to: '#22c55e', accent: '#bbf7d0', motif: 'grid' },
  },
  {
    id: 'alas-de-papel', title: 'Alas de Papel', tagline: 'Para volar sólo hace falta creer.',
    synopsis: 'Una niña construye un avión de papel gigante para encontrar a su abuelo, que se fue a vivir a las nubes.',
    genres: ['Animación', 'Familiar'], durationMin: 92, rating: 'AA', languages: ['ESP'], formats: ['2D', '3D'],
    status: 'soon', releaseOffsetDays: 30, director: 'Bruno Zamora', cast: ['Voces de Natalia Sosa'],
    art: { from: '#172554', to: '#f472b6', accent: '#fce7f3', motif: 'orbit' },
  },
  // ---- Eventos especiales ----
  {
    id: 'concierto-sinfonico', title: 'Sinfonía de Videojuegos en Concierto', eventLabel: 'Concierto en pantalla',
    tagline: 'La orquesta como nunca la escuchaste.',
    synopsis: 'Transmisión diferida del concierto sinfónico con las bandas sonoras más queridas de los videojuegos, grabado en el Palacio de Bellas Artes. Función única con sonido envolvente.',
    genres: ['Concierto'], durationMin: 140, rating: 'A', languages: ['ORIG'], formats: ['2D', 'MACRO_XE'],
    status: 'special', releaseOffsetDays: 0, director: 'Orquesta Sinfónica (demostración)', cast: [],
    art: { from: '#1e1b4b', to: '#a855f7', accent: '#fde047', motif: 'bars' },
  },
  {
    id: 'ciclo-cine-de-oro', title: 'Ciclo Cine de Oro Mexicano: Noches de Cabaret', eventLabel: 'Ciclo · Sala de Arte',
    tagline: 'Clásicos restaurados en 4K.',
    synopsis: 'Proyección restaurada de un clásico de la Época de Oro del cine mexicano, como parte del ciclo mensual de Sala de Arte.',
    genres: ['Clásico', 'Drama'], durationMin: 98, rating: 'B', languages: ['ESP'], formats: ['2D'],
    status: 'special', releaseOffsetDays: -4, director: 'Ciclo curado (demostración)', cast: [],
    art: { from: '#111827', to: '#9ca3af', accent: '#fef3c7', motif: 'sun' },
  },
  {
    id: 'festival-anime', title: 'Festival de Anime: Maratón de Invierno', eventLabel: 'Festival',
    tagline: 'Tres películas, una sola noche.',
    synopsis: 'Maratón con tres largometrajes de animación japonesa en idioma original con subtítulos. Incluye intermedios de 15 minutos.',
    genres: ['Animación', 'Festival'], durationMin: 330, rating: 'B', languages: ['SUB'], formats: ['2D'],
    status: 'special', releaseOffsetDays: -1, director: 'Selección del festival', cast: [],
    art: { from: '#3b0764', to: '#fb7185', accent: '#fef9c3', motif: 'stars' },
  },
  {
    id: 'opera-carmen', title: 'Ópera en Cines: Carmen', eventLabel: 'Ópera en vivo',
    tagline: 'Transmisión desde la sala de conciertos.',
    synopsis: 'La ópera de Bizet transmitida en alta definición con subtítulos en español. Duración aproximada con intermedio.',
    genres: ['Ópera'], durationMin: 195, rating: 'A', languages: ['SUB'], formats: ['2D'],
    status: 'special', releaseOffsetDays: 3, director: 'Transmisión en vivo (demostración)', cast: [],
    art: { from: '#450a0a', to: '#be123c', accent: '#fecdd3', motif: 'rings' },
  },
];

let cache: { key: string; list: Movie[] } | null = null;

export function getMovies(): Movie[] {
  const today = now();
  const key = dayKey(today);
  if (cache?.key === key) return cache.list;
  const list = SEEDS.map(({ releaseOffsetDays, ...m }) => ({
    ...m,
    releaseDate: dayKey(addDays(today, releaseOffsetDays)),
  }));
  cache = { key, list };
  return list;
}

export function getMovie(id: string | undefined): Movie | undefined {
  if (!id) return undefined;
  return getMovies().find((m) => m.id === id);
}

/** Es estreno si salió en los últimos 7 días. */
export function isPremiere(m: Movie): boolean {
  const seed = SEEDS.find((s) => s.id === m.id);
  return !!seed && m.status === 'now' && seed.releaseOffsetDays >= -7;
}
