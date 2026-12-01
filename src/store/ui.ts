import { create } from 'zustand';

interface UiState {
  cinemaPicker: { open: boolean; reason?: string; onPicked?: (id: string) => void };
  searchOpen: boolean;
  menuOpen: boolean;
  demoPanelOpen: boolean;
  openCinemaPicker: (opts?: { reason?: string; onPicked?: (id: string) => void }) => void;
  closeCinemaPicker: () => void;
  setSearch: (v: boolean) => void;
  setMenu: (v: boolean) => void;
  setDemoPanel: (v: boolean) => void;
}

export const useUi = create<UiState>()((set) => ({
  cinemaPicker: { open: false },
  searchOpen: false,
  menuOpen: false,
  demoPanelOpen: false,
  openCinemaPicker: (opts) => set({ cinemaPicker: { open: true, ...opts }, menuOpen: false }),
  closeCinemaPicker: () => set({ cinemaPicker: { open: false } }),
  setSearch: (searchOpen) => set({ searchOpen, menuOpen: false }),
  setMenu: (menuOpen) => set({ menuOpen }),
  setDemoPanel: (demoPanelOpen) => set({ demoPanelOpen }),
}));
