import { create } from 'zustand';
import { AppOperatingMode, BackendHealthStatus, StoreTenant } from '../types/domain';
import { APP_CONFIG } from '../config/env';
import { DEMO_STORES } from '../data/demoFixtures';

interface AppConfigState {
  mode: AppOperatingMode;
  apiBaseUrl: string;
  selectedStoreId: string;
  stores: StoreTenant[];
  healthStatus: BackendHealthStatus;
  setMode: (mode: AppOperatingMode) => void;
  setSelectedStoreId: (storeId: string) => void;
  setHealthStatus: (status: BackendHealthStatus) => void;
  getCurrentStore: () => StoreTenant;
}

export const useAppConfigStore = create<AppConfigState>((set, get) => ({
  mode: APP_CONFIG.initialMode,
  apiBaseUrl: APP_CONFIG.apiBaseUrl,
  selectedStoreId: DEMO_STORES[0].id,
  stores: DEMO_STORES,
  healthStatus: {
    healthy: false,
    status: 'unreachable',
    timestamp: new Date().toISOString(),
    errorMessage: 'Health check pending...',
  },
  setMode: (mode) => set({ mode }),
  setSelectedStoreId: (storeId) => set({ selectedStoreId: storeId }),
  setHealthStatus: (healthStatus) => set({ healthStatus }),
  getCurrentStore: () => {
    const state = get();
    return state.stores.find((s) => s.id === state.selectedStoreId) || state.stores[0];
  },
}));
