export type AppOperatingMode = 'live' | 'demo';

export type GarmentCategory = 'tops' | 'bottoms' | 'one-pieces';

export type TryOnJobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export type SkinToneId =
  | 'fair-ivory'
  | 'warm-beige'
  | 'golden-wheat'
  | 'medium-olive'
  | 'deep-espresso';

export interface SkinToneDescriptor {
  id: SkinToneId;
  label: string;
  undertone: 'Cool' | 'Neutral-Warm' | 'Warm Golden' | 'Warm Olive' | 'Deep Rich';
  swatchHex: string;
  bestColors: string[];
  avoidColors: string[];
  stylingSummary: string;
}

export interface BiometricStyleProfile {
  skinToneId: SkinToneId;
  skinToneLabel: string;
  undertone: string;
  skinSwatchHex: string;
  heightCm: number;
  weightKg: number;
  bmiIndex: number;
  recommendedSize: '38 (S)' | '40 (M)' | '42 (L)' | '44 (XL)';
  recommendedFit: 'Slim Tapered Fit' | 'Tailored Structured Fit' | 'Architectural Comfort Fit';
  proportionGuidance: string;
  colorHarmonyNote: string;
  autoDetectedFromPhoto: boolean;
}

export type PhotoValidationState =
  | 'idle'
  | 'pending'
  | 'validating'
  | 'valid'
  | 'invalid'
  | 'failed';

export type CatalogMatchingStage =
  | 'idle'
  | 'preparing_image'
  | 'analyzing_biometrics'
  | 'matching_catalog'
  | 'ranking_products'
  | 'auto_tryon_running'
  | 'completed'
  | 'failed';

export interface StoreTenant {
  id: string;
  code: string;
  name: string;
  city: string;
  tagline: string;
  specialties: string[];
  isActive: boolean;
  supportedCategories: GarmentCategory[];
}

export interface ProductItem {
  id: string;
  storeId: string;
  sku: string;
  name: string;
  category: GarmentCategory;
  subCategory: string;
  price: number;
  currency: string;
  stockCount: number;
  inStock: boolean;
  isActive: boolean;
  imageUrl: string;
  silhouetteType: 'formal-shirt' | 'linen-shirt' | 'tailored-trouser' | 'bandhgala-jacket' | 'silk-kurta';
  colorName: string;
  colorHex: string;
  material: string;
  fitType: string;
  availableSizes: string[];
  idealSkinTones?: SkinToneId[];
  idealHeightRangeCm?: [number, number];
  description: string;
  careInstructions?: string;
  updatedAt: string;
}

export interface RecommendationItem {
  rank: 1 | 2 | 3;
  product: ProductItem;
  aiMatchScore?: number;
  skinToneHarmonyScore?: number;
  bodyFitScore?: number;
  recommendedSize?: string;
  matchExplanation?: string;
  styleNotes?: string;
}

export interface ImageValidationResponse {
  valid: boolean;
  imageId?: string;
  personDetected: boolean;
  poseQuality: 'optimal' | 'acceptable' | 'poor';
  lightingQuality: 'optimal' | 'acceptable' | 'poor';
  garmentRegionClear: boolean;
  detectedSkinToneId?: SkinToneId;
  message: string;
  suggestions: string[];
  analyzedAt: string;
}

export interface RecommendationsResponse {
  sessionId: string;
  storeId: string;
  storeName: string;
  analyzedImageId: string;
  biometricProfile?: BiometricStyleProfile;
  recommendations: RecommendationItem[];
  totalCatalogSearched: number;
  generatedAt: string;
}

export interface CreateTryOnJobRequest {
  storeId: string;
  sessionId: string;
  productId: string;
  category: GarmentCategory;
  personImageBase64?: string;
  personImageId?: string;
}

export interface CreateTryOnJobResponse {
  jobId: string;
  status: TryOnJobStatus;
  storeId: string;
  productId: string;
  createdAt: string;
}

export interface TryOnJobRecord {
  jobId: string;
  storeId: string;
  storeName?: string;
  sessionId?: string;
  productId: string;
  productName?: string;
  productSku?: string;
  productCategory: GarmentCategory;
  status: TryOnJobStatus;
  personImageUrl?: string;
  garmentImageUrl?: string;
  resultImageUrl?: string;
  modelName?: string;
  failureReason?: string;
  downloadPermitted: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface FabricSwatchItem {
  id: string;
  storeId: string;
  code: string;
  name: string;
  material: string;
  colorName: string;
  colorHex: string;
  texturePattern: string;
  weightGsm: number;
  widthInches: number;
  pricePerMeter: number;
  currency: string;
  stockMeters: number;
  inStock: boolean;
  recommendedFor: ('Formal Shirt' | 'Trousers' | 'Kurta' | 'Suiting')[];
  notes: string;
}

export interface GarmentDesignTemplate {
  id: string;
  storeId: string;
  code: string;
  name: string;
  category: GarmentCategory;
  garmentType: string;
  collarStyle?: string;
  cuffStyle?: string;
  placketStyle?: string;
  fitProfile: string;
  description: string;
  previewSilhouette: 'formal-shirt' | 'linen-shirt' | 'tailored-trouser' | 'bandhgala-jacket' | 'silk-kurta';
  technicalSpecUrl?: string;
}

export interface AdminRecommendationRecord {
  id: string;
  storeId: string;
  sessionId: string;
  productId: string;
  productName: string;
  productSku: string;
  rank: 1 | 2 | 3;
  aiMatchScore: number;
  recordedReason: string;
  selectedForTryOn: boolean;
  createdAt: string;
}

export type AnalyticsEventType =
  | 'recommendation_view'
  | 'recommendation_click'
  | 'tryon_requested'
  | 'tryon_completed'
  | 'tryon_failed';

export interface AnalyticsEventRecord {
  id: string;
  storeId: string;
  eventType: AnalyticsEventType;
  sessionId: string;
  productId?: string;
  jobId?: string;
  timestamp: string;
}

export interface AdminDashboardSummary {
  storeId: string;
  catalogProductCount: number;
  activeProductCount: number;
  totalTryOnJobs: number;
  completedTryOnJobs: number;
  failedTryOnJobs: number;
  queuedOrProcessingJobs: number;
  recommendationEventsCount: number;
  recentJobs: TryOnJobRecord[];
  recentRecommendations: AdminRecommendationRecord[];
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: 'store_owner' | 'staff_stylist' | 'tenant_admin';
  authorizedStoreIds: string[];
  token: string;
}

export interface BackendHealthStatus {
  healthy: boolean;
  status: 'ok' | 'degraded' | 'unreachable';
  service?: string;
  timestamp: string;
  latencyMs?: number;
  errorMessage?: string;
}
