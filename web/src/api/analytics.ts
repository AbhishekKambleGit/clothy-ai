import { apiRequest } from './api';
import { AnalyticsEventRecord, AnalyticsEventType } from '../types/domain';
import { useAppConfigStore } from '../store/useAppConfigStore';
import { DEMO_ANALYTICS_EVENTS } from '../data/demoFixtures';

export async function fetchStoreAnalyticsEvents(params?: {
  storeId?: string;
  dateRange?: '7d' | '30d' | '90d' | 'all';
}): Promise<AnalyticsEventRecord[]> {
  const { mode, selectedStoreId } = useAppConfigStore.getState();
  const targetStore = params?.storeId || selectedStoreId;

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 200));
    return DEMO_ANALYTICS_EVENTS.filter((e) => e.storeId === targetStore);
  }

  const query = new URLSearchParams({
    storeId: targetStore,
    range: params?.dateRange || '30d',
  });

  return apiRequest(`/api/admin/analytics?${query.toString()}`, {
    method: 'GET',
  });
}

export async function recordAnalyticsEvent(params: {
  eventType: AnalyticsEventType;
  sessionId: string;
  productId?: string;
  jobId?: string;
}): Promise<void> {
  const { mode, selectedStoreId } = useAppConfigStore.getState();
  // Never write demo events to the real backend
  if (mode === 'demo') {
    return;
  }
  try {
    await apiRequest('/api/analytics/events', {
      method: 'POST',
      body: {
        storeId: selectedStoreId,
        ...params,
        timestamp: new Date().toISOString(),
      },
      timeoutMs: 3000,
    });
  } catch {
    // Non-blocking telemetry
  }
}
