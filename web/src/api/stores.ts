import { apiRequest } from './api';
import {
  FabricSwatchItem,
  GarmentDesignTemplate,
  AdminRecommendationRecord,
  TryOnJobRecord,
  AdminDashboardSummary,
} from '../types/domain';
import { useAppConfigStore } from '../store/useAppConfigStore';
import {
  DEMO_PRODUCTS,
  DEMO_FABRICS,
  DEMO_DESIGNS,
  DEMO_ADMIN_RECOMMENDATIONS,
  DEMO_TRYON_JOBS,
  DEMO_ANALYTICS_EVENTS,
} from '../data/demoFixtures';

export async function fetchStoreFabrics(storeId?: string): Promise<FabricSwatchItem[]> {
  const { mode, selectedStoreId } = useAppConfigStore.getState();
  const targetStore = storeId || selectedStoreId;

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 200));
    const matches = DEMO_FABRICS.filter((f) => f.storeId === targetStore);
    return matches.length > 0 ? matches : DEMO_FABRICS;
  }

  return apiRequest(`/api/admin/fabrics?storeId=${encodeURIComponent(targetStore)}`, {
    method: 'GET',
  });
}

export async function fetchStoreDesigns(storeId?: string): Promise<GarmentDesignTemplate[]> {
  const { mode, selectedStoreId } = useAppConfigStore.getState();
  const targetStore = storeId || selectedStoreId;

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 200));
    const matches = DEMO_DESIGNS.filter((d) => d.storeId === targetStore);
    return matches.length > 0 ? matches : DEMO_DESIGNS;
  }

  return apiRequest(`/api/admin/designs?storeId=${encodeURIComponent(targetStore)}`, {
    method: 'GET',
  });
}

export async function fetchAdminRecommendationsLog(
  storeId?: string
): Promise<AdminRecommendationRecord[]> {
  const { mode, selectedStoreId } = useAppConfigStore.getState();
  const targetStore = storeId || selectedStoreId;

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 200));
    return DEMO_ADMIN_RECOMMENDATIONS.filter((r) => r.storeId === targetStore);
  }

  return apiRequest(`/api/admin/recommendations?storeId=${encodeURIComponent(targetStore)}`, {
    method: 'GET',
  });
}

export async function fetchAdminTryOnJobs(storeId?: string): Promise<TryOnJobRecord[]> {
  const { mode, selectedStoreId } = useAppConfigStore.getState();
  const targetStore = storeId || selectedStoreId;

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 200));
    return DEMO_TRYON_JOBS.filter((j) => j.storeId === targetStore);
  }

  return apiRequest(`/api/admin/tryons?storeId=${encodeURIComponent(targetStore)}`, {
    method: 'GET',
  });
}

export async function fetchAdminDashboardSummary(
  storeId?: string
): Promise<AdminDashboardSummary> {
  const { mode, selectedStoreId } = useAppConfigStore.getState();
  const targetStore = storeId || selectedStoreId;

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 220));
    const products = DEMO_PRODUCTS.filter((p) => p.storeId === targetStore);
    const jobs = DEMO_TRYON_JOBS.filter((j) => j.storeId === targetStore);
    const recs = DEMO_ADMIN_RECOMMENDATIONS.filter((r) => r.storeId === targetStore);
    const events = DEMO_ANALYTICS_EVENTS.filter((e) => e.storeId === targetStore);

    return {
      storeId: targetStore,
      catalogProductCount: products.length,
      activeProductCount: products.filter((p) => p.isActive).length,
      totalTryOnJobs: jobs.length,
      completedTryOnJobs: jobs.filter((j) => j.status === 'completed').length,
      failedTryOnJobs: jobs.filter((j) => j.status === 'failed').length,
      queuedOrProcessingJobs: jobs.filter(
        (j) => j.status === 'queued' || j.status === 'processing'
      ).length,
      recommendationEventsCount: events.length,
      recentJobs: jobs,
      recentRecommendations: recs,
    };
  }

  return apiRequest(`/api/admin/dashboard?storeId=${encodeURIComponent(targetStore)}`, {
    method: 'GET',
  });
}
