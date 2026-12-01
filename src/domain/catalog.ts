import type { Format, Language, Movie, MovieStatus, Rating, Showtime } from './types';
import { normalize } from '../lib/format';
import { isPurchasable } from './availability';

export interface CatalogFilters {
  q: string;
  genres: string[];
  ratings: Rating[];
  languages: Language[];
  formats: Format[];
}

export const EMPTY_FILTERS: CatalogFilters = { q: '', genres: [], ratings: [], languages: [], formats: [] };

export function activeFilterCount(f: CatalogFilters): number {
  return f.genres.length + f.ratings.length + f.languages.length + f.formats.length;
}

export function filterMovies(movies: Movie[], status: MovieStatus, f: CatalogFilters): Movie[] {
  const nq = normalize(f.q);
  return movies.filter((m) => {
    if (m.status !== status) return false;
    if (nq && !normalize(`${m.title} ${m.genres.join(' ')} ${m.cast.join(' ')}`).includes(nq)) return false;
    if (f.genres.length && !m.genres.some((g) => f.genres.includes(g))) return false;
    if (f.ratings.length && !f.ratings.includes(m.rating)) return false;
    if (f.languages.length && !m.languages.some((l) => f.languages.includes(l))) return false;
    if (f.formats.length && !m.formats.some((x) => f.formats.includes(x))) return false;
    return true;
  });
}

/** Funciones comprables de una película respetando filtros de idioma/formato. */
export function purchasableFor(movieId: string, showtimes: Showtime[], nowMs: number, f?: Pick<CatalogFilters, 'languages' | 'formats'>): Showtime[] {
  return showtimes.filter((s) =>
    s.movieId === movieId &&
    isPurchasable(s, nowMs) &&
    (!f?.languages.length || f.languages.includes(s.language)) &&
    (!f?.formats.length || f.formats.includes(s.format)));
}

export function allGenres(movies: Movie[]): string[] {
  return [...new Set(movies.flatMap((m) => m.genres))].sort((a, b) => a.localeCompare(b, 'es'));
}
