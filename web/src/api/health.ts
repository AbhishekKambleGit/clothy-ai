import { apiRequest } from './api';
import { HealthResponseSchema } from '../schemas/apiSchemas';
import { BackendHealthStatus } from '../types/domain';
import { useAppConfigStore } from '../store/useAppConfigStore';

export async function checkBackendHealth(signal?: AbortSignal): Promise<BackendHealthStatus> {
  const start = performance.now();
  try {
    const data = await apiRequest('/health', {
      method: 'GET',
      schema: HealthResponseSchema,
      timeoutMs: 10000,
      signal,
    });
    const latencyMs = Math.round(performance.now() - start);
    const status: BackendHealthStatus = {
      healthy: true,
      status: 'ok',
      service: data.service || 'clothy-api-gateway',
      timestamp: data.timestamp || new Date().toISOString(),
      latencyMs,
    };
    useAppConfigStore.getState().setHealthStatus(status);
    return status;
  } catch (error) {
    const status: BackendHealthStatus = {
      healthy: false,
      status: 'unreachable',
      timestamp: new Date().toISOString(),
      errorMessage: error instanceof Error ? error.message : 'Backend unreachable',
    };
    useAppConfigStore.getState().setHealthStatus(status);
    return status;
  }
}
