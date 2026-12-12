import { ZodType, ZodTypeDef } from 'zod';
import { useAppConfigStore } from '../store/useAppConfigStore';
import { useAuthStore } from '../store/useAuthStore';

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly endpoint: string;
  public readonly code: string;
  public readonly isMissingContract: boolean;
  public readonly details?: unknown;

  constructor(params: {
    message: string;
    statusCode: number;
    endpoint: string;
    code?: string;
    isMissingContract?: boolean;
    details?: unknown;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.statusCode = params.statusCode;
    this.endpoint = params.endpoint;
    this.code = params.code || 'API_REQUEST_FAILED';
    this.isMissingContract = Boolean(params.isMissingContract);
    this.details = params.details;
  }
}

export interface ApiRequestOptions<T> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown | FormData;
  headers?: Record<string, string>;
  schema?: ZodType<T, ZodTypeDef, any>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/**
 * Shared typed HTTP client for Clothy AI.
 * Strictly honors Live Mode vs Demo Mode separation:
 * - Never switches to Demo Mode on failure.
 * - Attaches x-store-id tenant context and Bearer token when authenticated.
 */
export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions<T> = {}
): Promise<T> {
  const { apiBaseUrl, selectedStoreId } = useAppConfigStore.getState();
  const { adminUser } = useAuthStore.getState();

  const url = endpoint.startsWith('http')
    ? endpoint
    : `${apiBaseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? 30000);

  if (options.signal) {
    options.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'x-store-id': selectedStoreId,
    ...(options.headers || {}),
  };

  if (!isFormData && options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (adminUser?.token) {
    headers['Authorization'] = `Bearer ${adminUser.token}`;
  }

  try {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: isFormData
        ? (options.body as FormData)
        : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    let payload: unknown = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await response.json();
    } else {
      const text = await response.text();
      try {
        payload = text ? JSON.parse(text) : null;
      } catch {
        payload = { message: text };
      }
    }

    if (!response.ok) {
      const isMissing = response.status === 404 || response.status === 501;
      const errMsg =
        (payload && typeof payload === 'object' && 'message' in payload && typeof (payload as { message: unknown }).message === 'string'
          ? (payload as { message: string }).message
          : null) ||
        (isMissing
          ? `Endpoint ${options.method || 'GET'} ${endpoint} is not registered on the running backend server (${response.status}).`
          : `Request to ${endpoint} failed with HTTP ${response.status}.`);

      throw new ApiError({
        message: errMsg,
        statusCode: response.status,
        endpoint,
        code: isMissing ? 'BACKEND_CONTRACT_MISSING' : `HTTP_${response.status}`,
        isMissingContract: isMissing,
        details: payload,
      });
    }

    if (options.schema) {
      const parsed = options.schema.safeParse(payload);
      if (!parsed.success) {
        throw new ApiError({
          message: `Invalid API response contract from ${endpoint}: ${parsed.error.issues.map((i) => i.message).join(', ')}`,
          statusCode: response.status,
          endpoint,
          code: 'INVALID_RESPONSE_SCHEMA',
          details: parsed.error.format(),
        });
      }
      return parsed.data;
    }

    return payload as T;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof ApiError) {
      throw err;
    }
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    throw new ApiError({
      message: isAbort
        ? `Request to ${endpoint} timed out or was cancelled.`
        : `Cannot reach backend service at ${apiBaseUrl}${endpoint}. Verify that Express (port 3000) is running.`,
      statusCode: 0,
      endpoint,
      code: isAbort ? 'REQUEST_ABORTED' : 'NETWORK_UNREACHABLE',
      isMissingContract: false,
      details: err,
    });
  }
}
