import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Preferences {
  cinemaId: string | null;
  favorites: string[];
  recents: string[];
  location: { lat: number; lng: number } | null;
  setCinema: (id: string | null) => void;
  toggleFavorite: (id: string) => void;
  setLocation: (loc: { lat: number; lng: number } | null) => void;
}

/** Un único cine activo (corrige H-03: el selector acumulaba cines). */
export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      cinemaId: null,
      favorites: [],
      recents: [],
      location: null,
      setCinema: (id) =>
        set((s) => ({
          cinemaId: id,
          recents: id ? [id, ...s.recents.filter((r) => r !== id)].slice(0, 4) : s.recents,
        })),
      toggleFavorite: (id) =>
        set((s) => ({ favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id] })),
      setLocation: (location) => set({ location }),
    }),
    // La ubicación no se guarda: sólo vive mientras la pestaña está abierta.
    { name: 'cx-preferences', partialize: ({ cinemaId, favorites, recents }) => ({ cinemaId, favorites, recents }) },
  ),
);
