import { create } from 'zustand';

export interface Toast {
  id: number;
  tone: 'success' | 'info' | 'warning' | 'error';
  title: string;
  body?: string;
  action?: { label: string; onClick: () => void };
}

interface ToastState {
  toasts: Toast[];
  push: (t: Omit<Toast, 'id'>, ms?: number) => void;
  dismiss: (id: number) => void;
}

let seq = 1;
export const useToasts = create<ToastState>()((set, get) => ({
  toasts: [],
  push: (t, ms = 3800) => {
    const id = seq++;
    set((s) => ({ toasts: [...s.toasts.slice(-1), { ...t, id }] }));
    window.setTimeout(() => get().dismiss(id), ms);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = (t: Omit<Toast, 'id'>, ms?: number) => useToasts.getState().push(t, ms);
