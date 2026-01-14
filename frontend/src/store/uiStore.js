import { create } from 'zustand';

const useUiStore = create((set) => ({
  confirm: null,
  openConfirm: (options) => new Promise((resolve) => {
    set({ confirm: { ...options, resolve } });
  }),
  closeConfirm: () => set({ confirm: null })
}));

export default useUiStore;
