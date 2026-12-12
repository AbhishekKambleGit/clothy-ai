import { apiRequest, ApiError } from './api';
import {
  ProductItem,
  ImageValidationResponse,
  RecommendationsResponse,
  GarmentCategory,
  SkinToneId,
} from '../types/domain';
import {
  ProductsListResponseSchema,
  ProductItemSchema,
  ImageValidationResponseSchema,
  RecommendationsResponseSchema,
} from '../schemas/apiSchemas';
import { useAppConfigStore } from '../store/useAppConfigStore';
import { useStudioStore } from '../store/useStudioStore';
import {
  DEMO_PRODUCTS,
  DEMO_IMAGE_VALIDATION_SUCCESS,
} from '../data/demoFixtures';
import {
  computeBiometricStyleProfile,
  rankProductsByBiometrics,
} from '../utils/biometricStylist';

export async function fetchStoreProducts(params?: {
  storeId?: string;
  category?: GarmentCategory | 'all';
  search?: string;
  signal?: AbortSignal;
}): Promise<ProductItem[]> {
  const { mode, selectedStoreId } = useAppConfigStore.getState();
  const activeStoreId = params?.storeId || selectedStoreId;

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 180));
    return DEMO_PRODUCTS.filter((item) => {
      if (item.storeId !== activeStoreId) return false;
      if (params?.category && params.category !== 'all' && item.category !== params.category) {
        return false;
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q) ||
          item.material.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }

  const query = new URLSearchParams();
  query.set('storeId', activeStoreId);
  if (params?.category && params.category !== 'all') query.set('category', params.category);
  if (params?.search) query.set('search', params.search);

  const raw = await apiRequest(`/api/products?${query.toString()}`, {
    method: 'GET',
    schema: ProductsListResponseSchema,
    signal: params?.signal,
  });

  return Array.isArray(raw) ? raw : raw.products;
}

export async function fetchProductById(productId: string, signal?: AbortSignal): Promise<ProductItem> {
  const { mode } = useAppConfigStore.getState();

  if (mode === 'demo') {
    const found = DEMO_PRODUCTS.find((p) => p.id === productId);
    if (!found) {
      throw new ApiError({
        message: `Product ${productId} not found in Demo catalog.`,
        statusCode: 404,
        endpoint: `/api/products/${productId}`,
        code: 'PRODUCT_NOT_FOUND',
      });
    }
    return found;
  }

  return apiRequest(`/api/products/${productId}`, {
    method: 'GET',
    schema: ProductItemSchema,
    signal,
  });
}

export async function validateCustomerPhotograph(
  file: File,
  signal?: AbortSignal
): Promise<ImageValidationResponse> {
  const { mode, selectedStoreId } = useAppConfigStore.getState();

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 420));
    if (file.name.toLowerCase().includes('invalid') || file.name.toLowerCase().includes('dark')) {
      return {
        valid: false,
        personDetected: false,
        poseQuality: 'poor',
        lightingQuality: 'poor',
        garmentRegionClear: false,
        message: 'We could not detect a clear upper-body figure in this photograph.',
        suggestions: [
          'Stand facing the camera in even, front-facing indoor lighting.',
          'Ensure your shoulders, neckline, and torso are unobstructed.',
          'Avoid heavy shadows, mirror glare, or group photographs.',
        ],
        analyzedAt: new Date().toISOString(),
      };
    }
    return {
      ...DEMO_IMAGE_VALIDATION_SUCCESS,
      detectedSkinToneId: useStudioStore.getState().skinToneId || 'golden-wheat',
      analyzedAt: new Date().toISOString(),
    };
  }

  const formData = new FormData();
  formData.append('image', file);
  formData.append('storeId', selectedStoreId);

  return apiRequest('/api/images/analyze-image', {
    method: 'POST',
    body: formData,
    schema: ImageValidationResponseSchema,
    timeoutMs: 45000,
    signal,
  });
}

export async function fetchStoreRecommendations(params: {
  sessionId: string;
  imageId?: string;
  file?: File | null;
  category?: GarmentCategory;
  skinToneId?: SkinToneId;
  heightCm?: number;
  weightKg?: number;
  signal?: AbortSignal;
}): Promise<RecommendationsResponse> {
  const { mode, selectedStoreId, getCurrentStore } = useAppConfigStore.getState();
  const studioState = useStudioStore.getState();
  const currentStore = getCurrentStore();

  const profile = computeBiometricStyleProfile({
    skinToneId: params.skinToneId || studioState.skinToneId,
    heightCm: params.heightCm || studioState.heightCm,
    weightKg: params.weightKg || studioState.weightKg,
    autoDetected: true,
  });

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 380));
    const storePool = DEMO_PRODUCTS.filter((p) => p.storeId === selectedStoreId && p.isActive);
    const pool = storePool.length >= 3 ? storePool : DEMO_PRODUCTS.slice(0, 4);
    const ranked = rankProductsByBiometrics(pool, profile);

    return {
      sessionId: params.sessionId,
      storeId: selectedStoreId,
      storeName: currentStore.name,
      analyzedImageId: params.imageId || 'demo-img-customer-001',
      biometricProfile: profile,
      recommendations: ranked,
      totalCatalogSearched: pool.length,
      generatedAt: new Date().toISOString(),
    };
  }

  if (params.file) {
    const formData = new FormData();
    formData.append('image', params.file);
    formData.append('storeId', selectedStoreId);
    formData.append('sessionId', params.sessionId);
    formData.append('skinToneId', profile.skinToneId);
    formData.append('heightCm', String(profile.heightCm));
    formData.append('weightKg', String(profile.weightKg));
    if (params.category) formData.append('category', params.category);

    return apiRequest('/api/products/recommendations', {
      method: 'POST',
      body: formData,
      schema: RecommendationsResponseSchema,
      timeoutMs: 45000,
      signal: params.signal,
    });
  }

  return apiRequest('/api/products/recommendations', {
    method: 'POST',
    body: {
      storeId: selectedStoreId,
      sessionId: params.sessionId,
      imageId: params.imageId,
      category: params.category,
      skinToneId: profile.skinToneId,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
    },
    schema: RecommendationsResponseSchema,
    timeoutMs: 45000,
    signal: params.signal,
  });
}

export async function createOrUpdateCatalogProduct(
  product: Partial<ProductItem> & { name: string; sku: string; price: number; category: GarmentCategory }
): Promise<ProductItem> {
  const { mode } = useAppConfigStore.getState();
  if (mode === 'demo') {
    throw new ApiError({
      message: 'Demo Mode is read-only to prevent contaminating live store catalogs. Switch to Live Mode with a running backend to persist catalog changes.',
      statusCode: 403,
      endpoint: '/api/admin/products',
      code: 'DEMO_MODE_READ_ONLY',
    });
  }
  const method = product.id ? 'PATCH' : 'POST';
  const endpoint = product.id ? `/api/admin/products/${product.id}` : '/api/admin/products';
  return apiRequest(endpoint, {
    method,
    body: product,
    schema: ProductItemSchema,
  });
}
