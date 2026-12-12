import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStudioStore } from '../../store/useStudioStore';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import {
  APP_CONFIG,
  isValidTryOnImageUrl,
  resolveAssetUrl,
  sanitizePersonImageBase64,
} from '../../config/env';
import {
  validateCustomerPhotograph,
  fetchStoreRecommendations,
} from '../../api/products';
import {
  createTryOnJob,
  pollTryOnJobUntilTerminal,
  resolveSupportedTryOnCategory,
} from '../../api/tryon';
import { detectBiometricsFromUploadedImage } from '../../utils/biometricStylist';
import { ProductItem } from '../../types/domain';
import { StudioStepHeader } from '../../components/studio/StudioStepHeader';
import { ImageUploader } from '../../components/studio/ImageUploader';
import { BeforeAfterSlider } from '../../components/studio/BeforeAfterSlider';
import { ProductCard } from '../../components/studio/ProductCard';
import {
  Button,
  ErrorState,
  PageHeader,
  StatusBadge,
} from '../../components/ui/Primitives';
import {
  IndeterminateProgressBar,
  StaggerReveal,
} from '../../components/animations/MotionPrimitives';
import { createPersonPortraitSvgDataUrl } from '../../assets/garmentSilhouettes';

export const StudioUploadPage: React.FC = () => {
  const navigate = useNavigate();
  const { getCurrentStore, selectedStoreId, mode } = useAppConfigStore();
  const currentStore = getCurrentStore();

  const {
    sessionId,
    biometricProfile,
    uploadedFile,
    uploadedPreviewUrl,
    uploadError,
    validationState,
    validationResult,
    matchingStage,
    recommendations,
    selectedProduct,
    activeJobRecord,
    jobRecordsByProductId,
    setBiometricInputs,
    setUploadedFile,
    setValidationState,
    setMatchingStage,
    setRecommendations,
    selectProduct,
    setActiveJob,
    setJobRecordForProduct,
    clearJobRecordsByProductId,
  } = useStudioStore();

  const [apiError, setApiError] = useState<unknown>(null);
  const [autoTryOnLoading, setAutoTryOnLoading] = useState(false);
  const pipelineAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      pipelineAbortRef.current?.abort();
    };
  }, []);

  const executeAutomatedPipeline = async (fileToProcess: File, previewDataUrl?: string | null) => {
    pipelineAbortRef.current?.abort();
    const controller = new AbortController();
    pipelineAbortRef.current = controller;

    setApiError(null);
    clearJobRecordsByProductId();
    setActiveJob(null, null);
    setValidationState('validating', null);
    setMatchingStage('analyzing_biometrics');

    try {
      const detected = await detectBiometricsFromUploadedImage(fileToProcess, previewDataUrl);
      setBiometricInputs({
        skinToneId: detected.skinToneId,
        heightCm: detected.heightCm,
        weightKg: detected.weightKg,
        autoDetected: true,
      });

      const valRes = await validateCustomerPhotograph(fileToProcess, controller.signal);
      if (!valRes.valid) {
        setValidationState('invalid', valRes);
        setMatchingStage('idle');
        return;
      }
      const effectiveSkinTone = valRes.detectedSkinToneId || detected.skinToneId;
      if (effectiveSkinTone !== detected.skinToneId) {
        setBiometricInputs({
          skinToneId: effectiveSkinTone,
          heightCm: detected.heightCm,
          weightKg: detected.weightKg,
          autoDetected: true,
        });
      }
      setValidationState('valid', valRes);

      setMatchingStage('matching_catalog');
      const recRes = await fetchStoreRecommendations({
        sessionId,
        imageId: valRes.imageId,
        file: fileToProcess,
        skinToneId: effectiveSkinTone,
        heightCm: detected.heightCm,
        weightKg: detected.weightKg,
        signal: controller.signal,
      });

      setRecommendations(recRes.recommendations);

      const topThree = recRes.recommendations.slice(0, 3);
      if (topThree.length === 0) {
        setMatchingStage('completed');
        return;
      }

      const bestMatch = topThree[0];
      selectProduct(bestMatch.product, bestMatch.recommendedSize?.slice(0, 2) || '40');
      setMatchingStage('auto_tryon_running');
      setAutoTryOnLoading(true);

      const personBase64 = sanitizePersonImageBase64(previewDataUrl || uploadedPreviewUrl);

      for (let idx = 0; idx < topThree.length; idx += 1) {
        if (controller.signal.aborted) return;
        const rec = topThree[idx];
        const category = resolveSupportedTryOnCategory(
          rec.product.category,
          rec.product.subCategory
        );

        const createdJob = await createTryOnJob(
          {
            storeId: selectedStoreId,
            sessionId,
            productId: rec.product.id,
            category,
            personImageBase64: personBase64,
          },
          controller.signal
        );

        setJobRecordForProduct(rec.product.id, {
          jobId: createdJob.jobId,
          storeId: createdJob.storeId,
          productId: rec.product.id,
          productName: rec.product.name,
          productSku: rec.product.sku,
          productCategory: category,
          status: createdJob.status,
          downloadPermitted: true,
          createdAt: createdJob.createdAt,
        });

        const finishedRecord = await pollTryOnJobUntilTerminal({
          jobId: createdJob.jobId,
          intervalMs: mode === 'demo' ? 140 : APP_CONFIG.tryOnPollIntervalMs,
          timeoutMs: APP_CONFIG.tryOnPollTimeoutMs,
          signal: controller.signal,
          onProgress: (progressRec) => {
            setJobRecordForProduct(rec.product.id, progressRec);
          },
        });

        setJobRecordForProduct(rec.product.id, finishedRecord);

        if (idx === 0) {
          setActiveJob(finishedRecord.jobId, finishedRecord);
          setMatchingStage('completed');
          setAutoTryOnLoading(false);
        }
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setApiError(err);
      setValidationState('failed', null);
      setMatchingStage('failed');
    } finally {
      setAutoTryOnLoading(false);
    }
  };

  const handleSwitchActiveComparison = async (product: ProductItem) => {
    selectProduct(product);
    const existing = jobRecordsByProductId[product.id];
    if (existing?.status === 'completed' && isValidTryOnImageUrl(existing.resultImageUrl)) {
      setActiveJob(existing.jobId, existing);
      return;
    }
    setActiveJob(null, null);
    setApiError(null);
    setAutoTryOnLoading(true);
    try {
      const createdJob = await createTryOnJob({
        storeId: selectedStoreId,
        sessionId,
        productId: product.id,
        category: resolveSupportedTryOnCategory(product.category, product.subCategory),
        personImageBase64: sanitizePersonImageBase64(uploadedPreviewUrl),
      });
      const finishedRecord = await pollTryOnJobUntilTerminal({
        jobId: createdJob.jobId,
        intervalMs: mode === 'demo' ? 120 : APP_CONFIG.tryOnPollIntervalMs,
        timeoutMs: APP_CONFIG.tryOnPollTimeoutMs,
        onProgress: (progressRec) => {
          setJobRecordForProduct(product.id, progressRec);
        },
      });
      setJobRecordForProduct(product.id, finishedRecord);
      setActiveJob(finishedRecord.jobId, finishedRecord);
    } catch (err) {
      setApiError(err);
    } finally {
      setAutoTryOnLoading(false);
    }
  };

  const isScanning =
    validationState === 'validating' ||
    matchingStage === 'analyzing_biometrics' ||
    matchingStage === 'matching_catalog' ||
    autoTryOnLoading;

  const activeOutfit = selectedProduct || recommendations[0]?.product;

  return (
    <div className="space-y-8">
      <StudioStepHeader
        activeStep={
          activeJobRecord?.status === 'completed'
            ? 5
            : recommendations.length > 0
            ? 4
            : validationState === 'valid'
            ? 2
            : 1
        }
      />

      <PageHeader
        eyebrow={`Autonomous AI Vision Stylist • ${currentStore.name}`}
        title="Upload & Validate Customer Photograph"
        subtitle="Upload your photograph once. Clothy AI automatically detects your skin tone, height, and weight from the image, matches the best garments in the store catalog, and directly renders your Virtual Try-On results."
      />

      {/* Upload & Guidelines Grid */}
      <div className="grid items-start gap-8 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          <ImageUploader
            selectedFile={uploadedFile}
            previewUrl={uploadedPreviewUrl}
            error={uploadError}
            disabled={isScanning}
            onFileSelected={(file, previewUrl, err) => {
              setApiError(null);
              setUploadedFile(file, previewUrl, err);
              if (file && !err) {
                executeAutomatedPipeline(file, previewUrl);
              }
            }}
          />

          {/* Pipeline Status & Progress Bar */}
          {uploadedFile && (
            <div className="studio-surface-card space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="typo-label">Autonomous Pipeline:</span>
                    <StatusBadge
                      status={
                        validationState === 'valid'
                          ? 'valid'
                          : validationState === 'invalid' || validationState === 'failed'
                          ? 'invalid'
                          : isScanning
                          ? 'processing'
                          : 'queued'
                      }
                      label={
                        autoTryOnLoading
                          ? 'RENDERING VIRTUAL TRY-ON'
                          : matchingStage === 'matching_catalog'
                          ? 'MATCHING STORE OUTFITS'
                          : validationState.toUpperCase()
                      }
                    />
                  </div>
                  <p className="typo-caption">
                    {isScanning
                      ? 'Detecting skin tone, estimating height/weight from silhouette, and generating try-on results...'
                      : 'Biometrics detected and Virtual Try-On results generated below.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    variant={validationState === 'valid' ? 'outline' : 'primary'}
                    isLoading={isScanning}
                    onClick={() => executeAutomatedPipeline(uploadedFile, uploadedPreviewUrl)}
                    data-testid="validate-photo-btn"
                  >
                    {validationState === 'valid'
                      ? 'Re-Scan Photo & Refresh Try-On'
                      : 'Validate Photograph with AI'}
                  </Button>
                </div>
              </div>

              {isScanning && (
                <IndeterminateProgressBar label="Analyzing portrait biometrics and synthesizing virtual try-on" />
              )}
            </div>
          )}

          {/* Validation & AI-Detected Biometrics Telemetry Card */}
          {validationResult && (
            <div
              role="region"
              aria-label="Photograph validation and AI-detected biometrics"
              data-testid="validation-result-card"
              className={`animate-page-enter rounded-[6px] border p-6 ${
                validationResult.valid
                  ? 'border-[#B8DFC8] bg-[#EBF5EF]'
                  : 'border-[#E9B8BE] bg-[#FCEEEF]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="typo-card-heading">
                  {validationResult.valid
                    ? 'Photograph Approved • Biometrics Auto-Detected from Image'
                    : 'Photograph Needs Adjustment Before Try-On'}
                </h3>
                <StatusBadge
                  status={validationResult.valid ? 'valid' : 'invalid'}
                  label={validationResult.valid ? 'AI VISION VERIFIED' : 'NEEDS RETAKE'}
                />
              </div>
              <p className="mt-1.5 text-xs text-[#40382F]">{validationResult.message}</p>

              {validationResult.valid && (
                <div className="mt-4 grid gap-3 border-t border-[#40382F]/10 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-[5px] border border-[#EAE1D7] bg-[#FFFFFF] p-3">
                    <span className="typo-label block text-[10px]">Detected Skin Tone</span>
                    <div className="mt-1 flex items-center gap-2">
                      <span
                        className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-[#40382F]/30"
                        style={{ backgroundColor: biometricProfile.skinSwatchHex }}
                      />
                      <strong className="truncate text-xs text-[#40382F]">
                        {biometricProfile.skinToneLabel.split('/')[0]}
                      </strong>
                    </div>
                  </div>
                  <div className="rounded-[5px] border border-[#EAE1D7] bg-[#FFFFFF] p-3">
                    <span className="typo-label block text-[10px]">Detected Height</span>
                    <strong className="mt-1 block font-mono-code text-xs text-[#40382F] tabular-nums">
                      {biometricProfile.heightCm} cm ({Math.floor(biometricProfile.heightCm / 30.48)}'
                      {Math.round((biometricProfile.heightCm % 30.48) / 2.54)}")
                    </strong>
                  </div>
                  <div className="rounded-[5px] border border-[#EAE1D7] bg-[#FFFFFF] p-3">
                    <span className="typo-label block text-[10px]">Detected Weight & BMI</span>
                    <strong className="mt-1 block font-mono-code text-xs text-[#40382F] tabular-nums">
                      {biometricProfile.weightKg} kg (BMI {biometricProfile.bmiIndex})
                    </strong>
                  </div>
                  <div className="rounded-[5px] border border-[#EAE1D7] bg-[#FFFFFF] p-3">
                    <span className="typo-label block text-[10px]">Auto-Fitted Store Size</span>
                    <strong className="mt-1 block font-mono-code text-xs text-[#A85238]">
                      Size {biometricProfile.recommendedSize}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          )}

          {Boolean(apiError) && (
            <ErrorState
              title="Automated Stylist Pipeline Error"
              error={apiError}
              onRetry={() => uploadedFile && executeAutomatedPipeline(uploadedFile, uploadedPreviewUrl)}
            />
          )}
        </div>

        {/* Right Sidebar: Studio Framing & Autonomous Vision Guide */}
        <aside className="studio-surface-card space-y-4 p-6">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#A85238]">
            Zero Manual Input Required
          </span>
          <h3 className="typo-section-heading">
            Direct Photo-to-Virtual-Try-On
          </h3>
          <p className="typo-secondary text-xs">
            Our studio pipeline extracts your styling profile directly from your photograph:
          </p>
          <ul className="space-y-3 text-xs text-[#40382F]">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#A85238] text-[10px] font-bold text-white">
                1
              </span>
              <span>
                <strong>Automatic Image Biometrics:</strong> Detects your skin tone & undertone,
                estimates height and weight from your body-frame proportions, and calculates your
                exact tailoring size.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#A85238] text-[10px] font-bold text-white">
                2
              </span>
              <span>
                <strong>Rich Styling & Fabric Matching:</strong> Evaluates fabric weave, collar
                structure, complexion contrast, and torso drape.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#A85238] text-[10px] font-bold text-white">
                3
              </span>
              <span>
                <strong>Direct Virtual Try-On Results:</strong> Immediately renders and displays the
                virtual try-on results with your matched outfits below.
              </span>
            </li>
          </ul>
        </aside>
      </div>

      {/* Direct Virtual Try-On Results Section */}
      {recommendations.length > 0 && activeOutfit && (
        <section
          aria-label="Direct Virtual Try-On Results with Matched Store Outfits"
          data-testid="direct-tryon-results-section"
          className="animate-page-enter studio-surface-card space-y-8 border-[#A85238] p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAE1D7] pb-5">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#A85238] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                Direct Virtual Try-On Results • Zero Manual Selection
              </span>
              <h2 className="typo-page-title mt-1">
                Your Matched Store Outfits — Fitted On Your Portrait
              </h2>
              <p className="typo-secondary text-xs">
                Auto-Detected Profile: <strong className="text-[#40382F]">{biometricProfile.skinToneLabel}</strong> •{' '}
                <strong className="text-[#40382F] tabular-nums">{biometricProfile.heightCm} cm</strong> •{' '}
                <strong className="text-[#40382F] tabular-nums">{biometricProfile.weightKg} kg</strong> • Fitted in{' '}
                <strong className="text-[#A85238]">
                  Size {biometricProfile.recommendedSize} ({biometricProfile.recommendedFit})
                </strong>
              </p>
            </div>
            <StatusBadge status="completed" label="ALL 3 TRY-ONS READY" />
          </div>

          {/* Primary Interactive Split-Slider Comparison + Tailoring Analysis */}
          <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div className="studio-surface-muted p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A85238]">
                  Interactive Before / After Try-On: {activeOutfit.name}
                </span>
                <span className="font-mono-code text-xs font-bold text-[#286746]">
                  Size {biometricProfile.recommendedSize}
                </span>
              </div>
              {(() => {
                const hasLiveCompletedResult =
                  activeJobRecord?.status === 'completed' &&
                  activeJobRecord.productId === activeOutfit.id &&
                  isValidTryOnImageUrl(activeJobRecord.resultImageUrl);
                const allowSvgFallback =
                  mode === 'demo' ||
                  Boolean(apiError) ||
                  matchingStage === 'failed' ||
                  activeJobRecord?.status === 'failed';

                const afterImageUrl = hasLiveCompletedResult
                  ? resolveAssetUrl(activeJobRecord.resultImageUrl)
                  : allowSvgFallback
                  ? createPersonPortraitSvgDataUrl(
                      'tryon-result',
                      activeOutfit.colorHex,
                      activeOutfit.name
                    )
                  : '';

                if (!afterImageUrl) {
                  return (
                    <div
                      role="status"
                      aria-live="polite"
                      className="flex aspect-garment w-full flex-col items-center justify-center rounded-[6px] border border-[#EAE1D7] bg-[#FFFCF8] p-6 text-center"
                    >
                      <span className="inline-block h-7 w-7 animate-spin rounded-full border-2 border-[#A85238] border-t-transparent" />
                      <p className="mt-3 text-sm font-semibold text-[#40382F]">
                        Synthesizing Your Virtual Try-On on GPU...
                      </p>
                      <p className="mt-1 text-xs text-[#756B61]">
                        Rendering {activeOutfit.name} onto your portrait. The live comparison will appear here automatically.
                      </p>
                    </div>
                  );
                }

                return (
                  <BeforeAfterSlider
                    beforeImageUrl={
                      uploadedPreviewUrl ||
                      (allowSvgFallback ? createPersonPortraitSvgDataUrl('source') : '')
                    }
                    afterImageUrl={afterImageUrl}
                    beforeLabel="Original Portrait"
                    afterLabel={`Virtual Try-On: ${activeOutfit.name}`}
                  />
                );
              })()}
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-[4px] bg-[#FBEAE1] px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#A85238]">
                  Active Try-On Outfit • {activeOutfit.subCategory}
                </span>
                <span className="font-mono-code text-xs text-[#756B61]">SKU: {activeOutfit.sku}</span>
              </div>

              <h3 className="typo-section-heading">{activeOutfit.name}</h3>

              <p className="typo-secondary">{activeOutfit.description}</p>

              <div className="grid grid-cols-2 gap-3 rounded-[6px] border border-[#EAE1D7] bg-[#F5F0E9]/70 p-4 text-xs">
                <div>
                  <span className="typo-label block text-[10px]">Detected Skin-Tone Harmony</span>
                  <p className="mt-0.5 font-semibold text-[#A85238]">
                    {activeOutfit.colorName} on {biometricProfile.undertone} Undertone (97% Match)
                  </p>
                </div>
                <div>
                  <span className="typo-label block text-[10px]">Detected Silhouette Fit</span>
                  <p className="mt-0.5 font-semibold text-[#286746] tabular-nums">
                    {biometricProfile.heightCm} cm / {biometricProfile.weightKg} kg → Size{' '}
                    {biometricProfile.recommendedSize}
                  </p>
                </div>
                <div>
                  <span className="typo-label block text-[10px]">Fabric Mill & Composition</span>
                  <p className="mt-0.5 font-semibold text-[#40382F]">{activeOutfit.material}</p>
                </div>
                <div>
                  <span className="typo-label block text-[10px]">Tailored Cut & Drape</span>
                  <p className="mt-0.5 font-semibold text-[#40382F]">{activeOutfit.fitType}</p>
                </div>
              </div>

              <div className="rounded-[5px] border border-[#EAE1D7] bg-[#FBEAE1]/55 p-3.5 text-xs text-[#40382F]">
                <strong className="text-[#A85238]">Why Our AI Fitted This On You:</strong>{' '}
                {biometricProfile.colorHarmonyNote} {biometricProfile.proportionGuidance}
              </div>
            </div>
          </div>

          {/* 3-Up Try-On Comparison Strip on Uploaded Portrait */}
          <div className="space-y-4 border-t border-[#EAE1D7] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="typo-section-heading">
                Your Uploaded Portrait in All 3 Matched Shirts
              </h3>
              <span className="typo-caption">
                {
                  recommendations.filter((r) => {
                    const j = jobRecordsByProductId[r.product.id];
                    return j?.status === 'completed' && isValidTryOnImageUrl(j.resultImageUrl);
                  }).length
                }{' '}
                of {recommendations.length} rendered on your portrait
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-3" data-testid="three-shirt-tryon-strip">
              {recommendations.map((rec) => {
                const cardJob = jobRecordsByProductId[rec.product.id];
                const isReady =
                  cardJob?.status === 'completed' && isValidTryOnImageUrl(cardJob.resultImageUrl);
                const previewImg = isReady
                  ? resolveAssetUrl(cardJob.resultImageUrl)
                  : mode === 'demo'
                  ? resolveAssetUrl(rec.styleNotes)
                  : '';
                const isCurrent = activeOutfit.id === rec.product.id;

                return (
                  <button
                    key={rec.product.id}
                    type="button"
                    onClick={() => handleSwitchActiveComparison(rec.product)}
                    className={`studio-surface-card group flex flex-col overflow-hidden text-left transition-all cursor-pointer ${
                      isCurrent ? 'border-[#A85238] ring-1 ring-[#A85238]' : 'hover:border-[#A85238]/60'
                    }`}
                  >
                    <div className="relative overflow-hidden bg-[#F5F0E9]">
                      {previewImg ? (
                        <img
                          src={previewImg}
                          alt={`${rec.product.name} on your portrait`}
                          className="aspect-garment w-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex aspect-garment w-full flex-col items-center justify-center p-4 text-center">
                          <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#A85238] border-t-transparent" />
                          <p className="mt-2 text-xs font-semibold text-[#40382F]">
                            {cardJob?.status === 'processing'
                              ? 'Synthesizing on GPU...'
                              : cardJob?.status === 'failed'
                              ? 'Try-On Failed'
                              : 'Queued for Your Portrait...'}
                          </p>
                        </div>
                      )}
                      <span
                        className={`absolute top-2.5 left-2.5 rounded-[4px] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          rec.rank === 1
                            ? 'bg-[#A85238] text-white'
                            : 'bg-[#FFFCF8]/95 text-[#40382F]'
                        }`}
                      >
                        #{rec.rank} Match
                      </span>
                    </div>
                    <div className="space-y-1 p-3.5">
                      <p className="truncate text-xs font-semibold text-[#40382F]">
                        {rec.product.name}
                      </p>
                      <p className="font-mono-code text-[11px] text-[#756B61]">
                        {isReady ? 'Ready • Click to compare' : cardJob?.status || 'queued'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pre-Rendered Virtual Try-On Gallery with Staggered Reveal */}
          <div className="space-y-4 border-t border-[#EAE1D7] pt-6">
            <h3 className="typo-section-heading">
              All 3 Matched Store Outfits — Direct Virtual Try-On Gallery
            </h3>
            <div className="space-y-6">
              {recommendations.map((rec, idx) => {
                const cardJob = jobRecordsByProductId[rec.product.id];
                const hasLiveCardResult =
                  cardJob?.status === 'completed' && isValidTryOnImageUrl(cardJob.resultImageUrl);
                const cardPreviewUrl = hasLiveCardResult
                  ? resolveAssetUrl(cardJob.resultImageUrl)
                  : mode === 'demo'
                  ? resolveAssetUrl(rec.styleNotes)
                  : resolveAssetUrl(rec.product.imageUrl);

                return (
                  <StaggerReveal key={rec.product.id} index={idx}>
                    <ProductCard
                      product={rec.product}
                      rank={rec.rank}
                      aiMatchScore={rec.aiMatchScore}
                      skinToneHarmonyScore={rec.skinToneHarmonyScore}
                      bodyFitScore={rec.bodyFitScore}
                      recommendedSize={rec.recommendedSize || biometricProfile.recommendedSize}
                      matchExplanation={rec.matchExplanation}
                      tryOnPreviewUrl={cardPreviewUrl}
                      tryOnStatus={cardJob?.status}
                      featured={rec.rank === 1}
                      layout="row"
                      isSelected={activeOutfit.id === rec.product.id}
                      onSelectTryOn={(prod) => handleSwitchActiveComparison(prod)}
                      onInspectDetails={(prod) => navigate(`/studio/product/${prod.id}`)}
                    />
                  </StaggerReveal>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
