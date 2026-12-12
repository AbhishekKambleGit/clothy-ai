import { AppOperatingMode } from '../types/domain';

function getEnvVar(key: string, fallback: string): string {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    if (metaEnv && typeof metaEnv[key] === 'string' && metaEnv[key]!.trim() !== '') {
      return metaEnv[key]!.trim();
    }
  } catch {
    // Fallback for non-Vite test runners
  }
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key]!;
  }
  return fallback;
}

const rawApiBaseUrl = getEnvVar('VITE_API_BASE_URL', 'http://localhost:3000').replace(/\/+$/, '');
const useSameOriginProxy =
  rawApiBaseUrl.includes('.loca.lt') &&
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const APP_CONFIG = {
  apiBaseUrl: useSameOriginProxy ? '' : rawApiBaseUrl,
  rawApiBaseUrl,
  initialMode: (getEnvVar('VITE_APP_MODE', 'live').toLowerCase() === 'demo'
    ? 'demo'
    : 'live') as AppOperatingMode,
  tryOnPollIntervalMs: Number(getEnvVar('VITE_TRYON_POLL_INTERVAL_MS', '2500')) || 2500,
  tryOnPollTimeoutMs: Number(getEnvVar('VITE_TRYON_POLL_TIMEOUT_MS', '360000')) || 360000,
  maxUploadFileSizeBytes: 10 * 1024 * 1024, // 10 MB
  supportedImageMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
};

/**
 * Checks whether a returned image URL is a valid renderable URL or base64 data URI
 * (excluding empty strings or client-side SVG placeholders).
 */
export function isValidTryOnImageUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:image/svg+xml')) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/vton_assets/') ||
    trimmed.startsWith('/api/')
  );
}

/**
 * Resolves relative backend asset paths (e.g. `/vton_assets/...`) against `APP_CONFIG.apiBaseUrl`
 * while preserving absolute `http(s):`, `data:`, and `blob:` URLs.
 */
export function resolveAssetUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/vton_assets/') || trimmed.startsWith('/api/')) {
    return `${APP_CONFIG.apiBaseUrl}${trimmed}`;
  }
  return trimmed;
}

/**
 * Strips placeholder SVG data URLs so the backend falls back to its default studio portrait
 * instead of passing SVG bytes to PIL.
 */
export function sanitizePersonImageBase64(dataUrl?: string | null): string | undefined {
  if (!dataUrl) return undefined;
  const trimmed = dataUrl.trim();
  if (!trimmed || trimmed.startsWith('data:image/svg+xml')) {
    return undefined;
  }
  return trimmed;
}