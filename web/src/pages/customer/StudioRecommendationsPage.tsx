import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStudioStore } from '../../store/useStudioStore';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import { fetchStoreRecommendations } from '../../api/products';
import { isValidTryOnImageUrl, resolveAssetUrl } from '../../config/env';
import { recordAnalyticsEvent } from '../../api/analytics';
import { GarmentCategory, ProductItem } from '../../types/domain';
import { StudioStepHeader } from '../../components/studio/StudioStepHeader';
import { ProductCard } from '../../components/studio/ProductCard';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
} from '../../components/ui/Primitives';
import {
  IndeterminateProgressBar,
  StaggerReveal,
} from '../../components/animations/MotionPrimitives';

export const StudioRecommendationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { getCurrentStore, selectedStoreId, mode } = useAppConfigStore();
  const currentStore = getCurrentStore();

  const {
    sessionId,
    biometricProfile,
    uploadedFile,
    validationResult,
    matchingStage,
    recommendations,
    jobRecordsByProductId,
    setMatchingStage,
    setRecommendations,
    selectProduct,
  } = useStudioStore();

  const [categoryFilter, setCategoryFilter] = useState<GarmentCategory | 'all'>('all');
  const [apiError, setApiError] = useState<unknown>(null);

  const loadRecommendations = useCallback(async () => {
    setApiError(null);
    setMatchingStage('preparing_image');

    try {
      const response = await fetchStoreRecommendations({
        sessionId,
        imageId: validationResult?.imageId,
        file: uploadedFile,
        category: categoryFilter === 'all' ? undefined : categoryFilter,
      });
      setRecommendations(response.recommendations);
      recordAnalyticsEvent({
        eventType: 'recommendation_view',
        sessionId,
      });
    } catch (err) {
      setMatchingStage('failed');
      setApiError(err);
    }
  }, [sessionId, validationResult?.imageId, uploadedFile, categoryFilter, setMatchingStage, setRecommendations]);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations, selectedStoreId, mode]);

  const filteredRecommendations = recommendations.filter((rec) =>
    categoryFilter === 'all' ? true : rec.product.category === categoryFilter
  );

  const primaryRec = filteredRecommendations[0];
  const secondaryRecs = filteredRecommendations.slice(1, 3);

  const handleOpenComparison = (product: ProductItem) => {
    selectProduct(product);
    recordAnalyticsEvent({
      eventType: 'recommendation_click',
      sessionId,
      productId: product.id,
    });
    navigate('/studio/try-on');
  };

  const handleInspectDetails = (product: ProductItem) => {
    selectProduct(product);
    navigate(`/studio/product/${product.id}`);
  };

  const isLoading =
    matchingStage === 'preparing_image' ||
    matchingStage === 'matching_catalog' ||
    matchingStage === 'ranking_products';

  return (
    <div className="space-y-8">
      <StudioStepHeader activeStep={4} />

      <PageHeader
        eyebrow={`Direct Virtual Try-On Gallery • ${currentStore.name} (${currentStore.code})`}
        title={`Top 3 Curated Recommendations from ${currentStore.name}`}
        subtitle={`Automatically matched and synthesized for your AI-detected ${biometricProfile.skinToneLabel} (${biometricProfile.undertone} undertone), ${biometricProfile.heightCm} cm height, and ${biometricProfile.weightKg} kg frame in Size ${biometricProfile.recommendedSize}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'tops', 'bottoms'] as const).map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={categoryFilter === cat ? 'primary' : 'outline'}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat === 'all' ? 'All Categories' : cat === 'tops' ? 'Shirts & Tops' : 'Trousers & Bottoms'}
              </Button>
            ))}
          </div>
        }
      />

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          data-testid="catalog-matching-progress"
          className="studio-surface-card space-y-4 p-6"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A85238]">
            Synthesizing Virtual Try-Ons for Top 3 Biometric Store Matches...
          </p>
          <IndeterminateProgressBar label="Matching store catalog items" />
          <LoadingSkeleton rows={2} />
        </div>
      )}

      {matchingStage === 'failed' && Boolean(apiError) && (
        <ErrorState
          title="Store Recommendation Matching Failed"
          error={apiError}
          onRetry={loadRecommendations}
        />
      )}

      {!isLoading && matchingStage !== 'failed' && filteredRecommendations.length === 0 && (
        <EmptyState
          title="No Matching In-Store Products Found"
          description={`No active products in ${currentStore.name} matched the current filter criteria.`}
          actionLabel="Reset Category Filter"
          onAction={() => setCategoryFilter('all')}
        />
      )}

      {!isLoading && matchingStage !== 'failed' && primaryRec && (
        <div className="space-y-8" data-testid="recommendations-results-container">
          <StaggerReveal index={0}>
            <section aria-label="Primary Store Recommendation" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="typo-section-heading">
                  Primary Store Recommendation (#1 Match)
                </h2>
                <span className="typo-caption">
                  Auto-Fitted in <strong className="text-[#40382F]">Size {biometricProfile.recommendedSize}</strong>
                </span>
              </div>
              <ProductCard
                product={primaryRec.product}
                rank={1}
                aiMatchScore={primaryRec.aiMatchScore}
                skinToneHarmonyScore={primaryRec.skinToneHarmonyScore}
                bodyFitScore={primaryRec.bodyFitScore}
                recommendedSize={primaryRec.recommendedSize || biometricProfile.recommendedSize}
                matchExplanation={primaryRec.matchExplanation}
                tryOnPreviewUrl={
                  jobRecordsByProductId[primaryRec.product.id]?.status === 'completed' &&
                  isValidTryOnImageUrl(jobRecordsByProductId[primaryRec.product.id]?.resultImageUrl)
                    ? resolveAssetUrl(jobRecordsByProductId[primaryRec.product.id]?.resultImageUrl)
                    : mode === 'demo'
                    ? resolveAssetUrl(primaryRec.styleNotes)
                    : resolveAssetUrl(primaryRec.product.imageUrl)
                }
                featured
                onSelectTryOn={handleOpenComparison}
                onInspectDetails={handleInspectDetails}
              />
            </section>
          </StaggerReveal>

          {secondaryRecs.length > 0 && (
            <section aria-label="Secondary Store Recommendations" className="space-y-4">
              <h2 className="typo-section-heading">
                Alternative Curated Store Matches (#2 & #3)
              </h2>
              <div className="grid items-stretch gap-6 md:grid-cols-2">
                {secondaryRecs.map((rec, idx) => (
                  <StaggerReveal key={rec.product.id} index={idx + 1}>
                    <ProductCard
                      product={rec.product}
                      rank={rec.rank}
                      aiMatchScore={rec.aiMatchScore}
                      skinToneHarmonyScore={rec.skinToneHarmonyScore}
                      bodyFitScore={rec.bodyFitScore}
                      recommendedSize={rec.recommendedSize || biometricProfile.recommendedSize}
                      matchExplanation={rec.matchExplanation}
                      tryOnPreviewUrl={
                        jobRecordsByProductId[rec.product.id]?.status === 'completed' &&
                        isValidTryOnImageUrl(jobRecordsByProductId[rec.product.id]?.resultImageUrl)
                          ? resolveAssetUrl(jobRecordsByProductId[rec.product.id]?.resultImageUrl)
                          : mode === 'demo'
                          ? resolveAssetUrl(rec.styleNotes)
                          : resolveAssetUrl(rec.product.imageUrl)
                      }
                      onSelectTryOn={handleOpenComparison}
                      onInspectDetails={handleInspectDetails}
                    />
                  </StaggerReveal>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
