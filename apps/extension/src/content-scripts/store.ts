import { create } from 'zustand';
import { PageDiagnostics } from '@marketrank/marketplace-core';

interface ExtensionState {
  diagnostics: PageDiagnostics | null;
  seoScore: any | null;
  loading: boolean;
  isOpen: boolean;
  setDiagnostics: (d: PageDiagnostics | null) => void;
  setSeoScore: (score: any) => void;
  setLoading: (l: boolean) => void;
  setIsOpen: (open: boolean) => void;
}

export const useExtensionStore = create<ExtensionState>((set) => ({
  diagnostics: null,
  seoScore: null,
  loading: false,
  isOpen: true,
  setDiagnostics: (d) => set({ diagnostics: d }),
  setSeoScore: (score) => set({ seoScore: score }),
  setLoading: (l) => set({ loading: l }),
  setIsOpen: (open) => set({ isOpen: open })
}));
