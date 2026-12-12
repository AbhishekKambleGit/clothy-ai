import { apiRequest, ApiError } from './api';
import {
  CreateTryOnJobRequest,
  CreateTryOnJobResponse,
  TryOnJobRecord,
  GarmentCategory,
} from '../types/domain';
import {
  CreateTryOnJobResponseSchema,
  TryOnJobRecordSchema,
} from '../schemas/apiSchemas';
import { APP_CONFIG, sanitizePersonImageBase64 } from '../config/env';
import { useAppConfigStore } from '../store/useAppConfigStore';
import { DEMO_TRYON_JOBS, DEMO_PRODUCTS } from '../data/demoFixtures';
import { createPersonPortraitSvgDataUrl } from '../assets/garmentSilhouettes';

// In-memory tracker strictly for Demo Mode simulated polling transitions
const demoJobPollCounts = new Map<string, {
  pollCount: number;
  record: TryOnJobRecord;
}>();

/**
 * Normalizes product sub-category/category so formal shirts always map to 'tops'.
 */
export function resolveSupportedTryOnCategory(
  category: GarmentCategory,
  subCategory?: string
): GarmentCategory {
  if (subCategory && subCategory.toLowerCase().includes('shirt')) {
    return 'tops';
  }
  return category;
}

export async function createTryOnJob(
  payload: CreateTryOnJobRequest,
  signal?: AbortSignal
): Promise<CreateTryOnJobResponse> {
  const { mode, selectedStoreId, getCurrentStore } = useAppConfigStore.getState();

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 350));
    const product = DEMO_PRODUCTS.find((p) => p.id === payload.productId) || DEMO_PRODUCTS[0];
    const jobId = `job-demo-${Date.now().toString(36)}`;
    const now = new Date().toISOString();

    const initialRecord: TryOnJobRecord = {
      jobId,
      storeId: selectedStoreId,
      storeName: getCurrentStore().name,
      sessionId: payload.sessionId,
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      productCategory: resolveSupportedTryOnCategory(payload.category, product.subCategory),
      status: 'queued',
      personImageUrl: payload.personImageBase64 || createPersonPortraitSvgDataUrl('source'),
      garmentImageUrl: product.imageUrl,
      modelName: `clothy-vton-diffusion-v2.1 (${payload.category}) [DEMO]`,
      downloadPermitted: true,
      createdAt: now,
    };

    demoJobPollCounts.set(jobId, { pollCount: 0, record: initialRecord });

    return {
      jobId,
      status: 'queued',
      storeId: selectedStoreId,
      productId: product.id,
      createdAt: now,
    };
  }

  const sanitizedPayload: CreateTryOnJobRequest = {
    ...payload,
    personImageBase64: sanitizePersonImageBase64(payload.personImageBase64),
  };

  const response = await apiRequest('/api/tryons', {
    method: 'POST',
    body: sanitizedPayload,
    schema: CreateTryOnJobResponseSchema,
    timeoutMs: 45000,
    signal,
  });

  if (!response.jobId || response.jobId.trim() === '') {
    throw new ApiError({
      message: 'POST /api/tryons did not return a valid jobId. Cannot initiate status polling.',
      statusCode: 500,
      endpoint: '/api/tryons',
      code: 'INVALID_JOB_ID',
    });
  }

  return response;
}

export async function getTryOnJobStatus(
  jobId: string,
  signal?: AbortSignal
): Promise<TryOnJobRecord> {
  if (!jobId || jobId.trim() === '') {
    throw new ApiError({
      message: 'Cannot poll try-on status without a valid jobId.',
      statusCode: 400,
      endpoint: '/api/tryons/:jobId',
      code: 'MISSING_JOB_ID',
    });
  }

  const { mode } = useAppConfigStore.getState();

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 250));
    const tracked = demoJobPollCounts.get(jobId);
    if (tracked) {
      tracked.pollCount += 1;
      if (tracked.pollCount === 1) {
        tracked.record = { ...tracked.record, status: 'processing' };
      } else if (tracked.pollCount >= 2) {
        const product = DEMO_PRODUCTS.find((p) => p.id === tracked.record.productId) || DEMO_PRODUCTS[0];
        tracked.record = {
          ...tracked.record,
          status: 'completed',
          resultImageUrl: createPersonPortraitSvgDataUrl('tryon-result', product.colorHex, product.name),
          completedAt: new Date().toISOString(),
        };
      }
      return tracked.record;
    }

    const staticDemo = DEMO_TRYON_JOBS.find((j) => j.jobId === jobId);
    if (staticDemo) return staticDemo;

    throw new ApiError({
      message: `Try-on job ${jobId} was not found in Demo session state.`,
      statusCode: 404,
      endpoint: `/api/tryons/${jobId}`,
      code: 'JOB_NOT_FOUND',
    });
  }

  return apiRequest(`/api/tryons/${encodeURIComponent(jobId)}`, {
    method: 'GET',
    schema: TryOnJobRecordSchema,
    signal,
  });
}

export interface PollTryOnOptions {
  jobId: string;
  intervalMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  onProgress?: (record: TryOnJobRecord, attempt: number) => void;
}

/**
 * Bounded polling helper for GET /api/tryons/:jobId.
 * Supports queued -> processing -> completed / failed transitions, timeout enforcement, and unmount cancellation.
 */
export async function pollTryOnJobUntilTerminal(
  options: PollTryOnOptions
): Promise<TryOnJobRecord> {
  const {
    jobId,
    intervalMs = 1500,
    timeoutMs = APP_CONFIG.tryOnPollTimeoutMs,
    signal,
    onProgress,
  } = options;

  if (!jobId || jobId.trim() === '') {
    throw new ApiError({
      message: 'Valid jobId is required before starting polling.',
      statusCode: 400,
      endpoint: '/api/tryons/:jobId',
      code: 'MISSING_JOB_ID',
    });
  }

  const startTime = Date.now();
  let attempt = 0;

  while (true) {
    if (signal?.aborted) {
      throw new ApiError({
        message: 'Try-on status polling was cancelled.',
        statusCode: 0,
        endpoint: `/api/tryons/${jobId}`,
        code: 'POLLING_ABORTED',
      });
    }

    if (Date.now() - startTime > timeoutMs) {
      throw new ApiError({
        message: `Virtual try-on job ${jobId} timed out after ${Math.round(timeoutMs / 1000)}s while waiting for completion.`,
        statusCode: 408,
        endpoint: `/api/tryons/${jobId}`,
        code: 'POLLING_TIMEOUT',
      });
    }

    attempt += 1;
    const record = await getTryOnJobStatus(jobId, signal);
    onProgress?.(record, attempt);

    if (record.status === 'completed' || record.status === 'failed') {
      return record;
    }

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, intervalMs);
      if (signal) {
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(
              new ApiError({
                message: 'Polling cancelled on unmount.',
                statusCode: 0,
                endpoint: `/api/tryons/${jobId}`,
                code: 'POLLING_ABORTED',
              })
            );
          },
          { once: true }
        );
      }
    });
  }
}
