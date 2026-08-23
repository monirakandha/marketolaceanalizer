import { create } from 'zustand';
import { UnifiedListing, AnalysisResult } from '@marketrank/types';

interface AppState {
  token: string | null;
  currentListing: Partial<UnifiedListing> | null;
  analysisResult: AnalysisResult | null;
  status: string;
  isLoading: boolean;
  setToken: (token: string | null) => void;
  setCurrentListing: (listing: Partial<UnifiedListing> | null) => void;
  setAnalysisResult: (result: AnalysisResult | null) => void;
  setStatus: (status: string) => void;
  setIsLoading: (isLoading: boolean) => void;
  reset: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  token: null,
  currentListing: null,
  analysisResult: null,
  status: 'Ready',
  isLoading: false,
  setToken: (token) => set({ token }),
  setCurrentListing: (currentListing) => set({ currentListing }),
  setAnalysisResult: (analysisResult) => set({ analysisResult }),
  setStatus: (status) => set({ status }),
  setIsLoading: (isLoading) => set({ isLoading }),
  reset: () => set({ currentListing: null, analysisResult: null, status: 'Ready', isLoading: false }),
}));
