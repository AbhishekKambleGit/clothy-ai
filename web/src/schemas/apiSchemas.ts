import { z } from 'zod';

export const GarmentCategorySchema = z.enum(['tops', 'bottoms', 'one-pieces']);

export const TryOnJobStatusSchema = z.enum(['queued', 'processing', 'completed', 'failed']);

export const HealthResponseSchema = z.object({
  status: z.string().optional(),
  ok: z.boolean().optional(),
  service: z.string().optional(),
  timestamp: z.string().optional(),
}).passthrough();

export const ProductItemSchema = z.object({
  id: z.string(),
  storeId: z.string().default('store-royal-menswear-solapur'),
  sku: z.string(),
  name: z.string(),
  category: GarmentCategorySchema,
  subCategory: z.string().default('Formal Shirt'),
  price: z.number().nonnegative(),
  currency: z.string().default('INR'),
  stockCount: z.number().int().nonnegative().default(0),
  inStock: z.boolean().default(true),
  isActive: z.boolean().default(true),
  imageUrl: z.string().default(''),
  silhouetteType: z.enum([
    'formal-shirt',
    'linen-shirt',
    'tailored-trouser',
    'bandhgala-jacket',
    'silk-kurta',
  ]).default('formal-shirt'),
  colorName: z.string().default('Ivory'),
  colorHex: z.string().default('#FAF7F2'),
  material: z.string().default('100% Giza Cotton'),
  fitType: z.string().default('Tailored Regular Fit'),
  availableSizes: z.array(z.string()).default(['38', '40', '42', '44']),
  description: z.string().default(''),
  careInstructions: z.string().optional(),
  updatedAt: z.string().default(() => new Date().toISOString()),
});

export const ProductsListResponseSchema = z.union([
  z.array(ProductItemSchema),
  z.object({
    products: z.array(ProductItemSchema),
    total: z.number().optional(),
  }),
]);

export const ImageValidationResponseSchema = z.object({
  valid: z.boolean(),
  imageId: z.string().optional(),
  personDetected: z.boolean().default(true),
  poseQuality: z.enum(['optimal', 'acceptable', 'poor']).default('optimal'),
  lightingQuality: z.enum(['optimal', 'acceptable', 'poor']).default('optimal'),
  garmentRegionClear: z.boolean().default(true),
  detectedSkinToneId: z
    .enum(['fair-ivory', 'warm-beige', 'golden-wheat', 'medium-olive', 'deep-espresso'])
    .optional(),
  message: z.string(),
  suggestions: z.array(z.string()).default([]),
  analyzedAt: z.string().default(() => new Date().toISOString()),
});

export const RecommendationItemSchema = z.object({
  rank: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  product: ProductItemSchema,
  aiMatchScore: z.number().min(0).max(100).optional(),
  matchExplanation: z.string().optional(),
  styleNotes: z.string().optional(),
});

export const RecommendationsResponseSchema = z.object({
  sessionId: z.string(),
  storeId: z.string(),
  storeName: z.string().default('Current Store Catalog'),
  analyzedImageId: z.string().default('img-uploaded'),
  recommendations: z.array(RecommendationItemSchema).max(3),
  totalCatalogSearched: z.number().int().nonnegative().default(0),
  generatedAt: z.string().default(() => new Date().toISOString()),
});

export const CreateTryOnJobResponseSchema = z.object({
  jobId: z.string().min(1, 'Valid jobId is required to begin polling'),
  status: TryOnJobStatusSchema,
  storeId: z.string().default('store-royal-menswear-solapur'),
  productId: z.string(),
  createdAt: z.string().default(() => new Date().toISOString()),
});

export const TryOnJobRecordSchema = z.object({
  jobId: z.string().min(1),
  storeId: z.string().default('store-royal-menswear-solapur'),
  storeName: z.string().optional(),
  sessionId: z.string().optional(),
  productId: z.string(),
  productName: z.string().optional(),
  productSku: z.string().optional(),
  productCategory: GarmentCategorySchema.default('tops'),
  status: TryOnJobStatusSchema,
  personImageUrl: z.string().optional(),
  garmentImageUrl: z.string().optional(),
  resultImageUrl: z.string().optional(),
  modelName: z.string().optional(),
  failureReason: z.string().optional(),
  downloadPermitted: z.boolean().default(true),
  createdAt: z.string(),
  completedAt: z.string().optional(),
});

export const AdminAuthResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().email(),
    fullName: z.string(),
    role: z.enum(['store_owner', 'staff_stylist', 'tenant_admin']).default('store_owner'),
    authorizedStoreIds: z.array(z.string()).default(['store-royal-menswear-solapur']),
  }),
  token: z.string().min(1),
});
