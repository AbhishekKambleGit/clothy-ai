import { create } from 'zustand';
import {
  PhotoValidationState,
  ImageValidationResponse,
  RecommendationItem,
  ProductItem,
  TryOnJobRecord,
  CatalogMatchingStage,
  SkinToneId,
  BiometricStyleProfile,
} from '../types/domain';
import { computeBiometricStyleProfile } from '../utils/biometricStylist';

export type StudioStep = 1 | 2 | 3 | 4 | 5;

interface StudioSessionState {
  sessionId: string;
  currentStep: StudioStep;
  autoPilotEnabled: boolean;
  skinToneId: SkinToneId;
  heightCm: number;
  weightKg: number;
  biometricProfile: BiometricStyleProfile;
  uploadedFile: File | null;
  uploadedPreviewUrl: string | null;
  uploadError: string | null;
  validationState: PhotoValidationState;
  validationResult: ImageValidationResponse | null;
  matchingStage: CatalogMatchingStage;
  recommendations: RecommendationItem[];
  selectedProduct: ProductItem | null;
  selectedSize: string;
  activeJobId: string | null;
  activeJobRecord: TryOnJobRecord | null;
  jobRecordsByProductId: Record<string, TryOnJobRecord>;
  setStep: (step: StudioStep) => void;
  setAutoPilotEnabled: (enabled: boolean) => void;
  setBiometricInputs: (params: {
    skinToneId?: SkinToneId;
    heightCm?: number;
    weightKg?: number;
    autoDetected?: boolean;
  }) => void;
  setUploadedFile: (file: File | null, previewUrl: string | null, error?: string | null) => void;
  setValidationState: (state: PhotoValidationState, result?: ImageValidationResponse | null) => void;
  setMatchingStage: (stage: CatalogMatchingStage) => void;
  setRecommendations: (items: RecommendationItem[]) => void;
  selectProduct: (product: ProductItem | null, size?: string) => void;
  setSelectedSize: (size: string) => void;
  setActiveJob: (jobId: string | null, record?: TryOnJobRecord | null) => void;
  setJobRecordForProduct: (productId: string, record: TryOnJobRecord) => void;
  clearJobRecordsByProductId: () => void;
  resetSession: () => void;
}

function generateSessionId(): string {
  return `sess-${Math.random().toString(36).substring(2, 8)}`;
}

const DEFAULT_PROFILE = computeBiometricStyleProfile({
  skinToneId: 'golden-wheat',
  heightCm: 176,
  weightKg: 72,
  autoDetected: true,
});

export const useStudioStore = create<StudioSessionState>((set) => ({
  sessionId: generateSessionId(),
  currentStep: 1,
  autoPilotEnabled: true,
  skinToneId: 'golden-wheat',
  heightCm: 176,
  weightKg: 72,
  biometricProfile: DEFAULT_PROFILE,
  uploadedFile: null,
  uploadedPreviewUrl: null,
  uploadError: null,
  validationState: 'idle',
  validationResult: null,
  matchingStage: 'idle',
  recommendations: [],
  selectedProduct: null,
  selectedSize: '40',
  activeJobId: null,
  activeJobRecord: null,
  jobRecordsByProductId: {},
  setStep: (step) => set({ currentStep: step }),
  setAutoPilotEnabled: (autoPilotEnabled) => set({ autoPilotEnabled }),
  setBiometricInputs: (params) =>
    set((state) => {
      const nextSkin = params.skinToneId ?? state.skinToneId;
      const nextHeight = params.heightCm ?? state.heightCm;
      const nextWeight = params.weightKg ?? state.weightKg;
      const nextProfile = computeBiometricStyleProfile({
        skinToneId: nextSkin,
        heightCm: nextHeight,
        weightKg: nextWeight,
        autoDetected: params.autoDetected ?? state.biometricProfile.autoDetectedFromPhoto,
      });
      return {
        skinToneId: nextSkin,
        heightCm: nextHeight,
        weightKg: nextWeight,
        biometricProfile: nextProfile,
        selectedSize: nextProfile.recommendedSize.slice(0, 2),
      };
    }),
  setUploadedFile: (file, previewUrl, error = null) =>
    set({
      uploadedFile: file,
      uploadedPreviewUrl: previewUrl,
      uploadError: error,
      validationState: file ? 'pending' : 'idle',
      validationResult: null,
      activeJobId: null,
      activeJobRecord: null,
      jobRecordsByProductId: {},
    }),
  setValidationState: (validationState, validationResult = null) =>
    set({
      validationState,
      validationResult,
      currentStep: validationState === 'valid' ? 3 : 2,
    }),
  setMatchingStage: (matchingStage) => set({ matchingStage }),
  setRecommendations: (recommendations) =>
    set((state) => ({
      recommendations,
      selectedProduct: recommendations[0]?.product || state.selectedProduct,
      matchingStage: 'completed',
      currentStep: 4,
    })),
  selectProduct: (product, size) =>
    set((state) => ({
      selectedProduct: product,
      selectedSize: size || state.biometricProfile.recommendedSize.slice(0, 2) || '40',
    })),
  setSelectedSize: (selectedSize) => set({ selectedSize }),
  setActiveJob: (activeJobId, activeJobRecord = null) =>
    set((state) => ({
      activeJobId,
      activeJobRecord,
      jobRecordsByProductId:
        activeJobRecord && activeJobRecord.productId
          ? { ...state.jobRecordsByProductId, [activeJobRecord.productId]: activeJobRecord }
          : state.jobRecordsByProductId,
      currentStep: 5,
    })),
  setJobRecordForProduct: (productId, record) =>
    set((state) => ({
      jobRecordsByProductId: {
        ...state.jobRecordsByProductId,
        [productId]: record,
      },
    })),
  clearJobRecordsByProductId: () => set({ jobRecordsByProductId: {} }),
  resetSession: () =>
    set({
      sessionId: generateSessionId(),
      currentStep: 1,
      uploadedFile: null,
      uploadedPreviewUrl: null,
      uploadError: null,
      validationState: 'idle',
      validationResult: null,
      matchingStage: 'idle',
      recommendations: [],
      selectedProduct: null,
      selectedSize: '40',
      activeJobId: null,
      activeJobRecord: null,
      jobRecordsByProductId: {},
    }),
}));
