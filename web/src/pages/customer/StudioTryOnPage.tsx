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
  createTryOnJob,
  pollTryOnJobUntilTerminal,
  resolveSupportedTryOnCategory,
} from '../../api/tryon';
import { recordAnalyticsEvent } from '../../api/analytics';
import { DEMO_PRODUCTS } from '../../data/demoFixtures';
import { createPersonPortraitSvgDataUrl } from '../../assets/garmentSilhouettes';
import { StudioStepHeader } from '../../components/studio/StudioStepHeader';
import { BeforeAfterSlider } from '../../components/studio/BeforeAfterSlider';
import {
  Button,
  ErrorState,
  PageHeader,
  StatusBadge,
} from '../../components/ui/Primitives';
import { TryOnJobStatus } from '../../types/domain';

export const StudioTryOnPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedStoreId, getCurrentStore, mode } = useAppConfigStore();
  const currentStore = getCurrentStore();

  const {
    sessionId,
    uploadedPreviewUrl,
    selectedProduct,
    selectedSize,
    activeJobRecord,
    selectProduct,
    setActiveJob,
  } = useStudioStore();

  // If user navigated directly in Demo Mode without choosing a product, stage the #1 store product
  const activeProduct = selectedProduct || (mode === 'demo' ? DEMO_PRODUCTS[0] : null);
  const portraitUrl =
    uploadedPreviewUrl ||
    (mode === 'demo'
      ? createPersonPortraitSvgDataUrl('source')
      : resolveAssetUrl('/vton_assets/customer_portrait_default.jpg'));

  const [jobStatus, setJobStatus] = useState<TryOnJobStatus | 'idle'>('idle');
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [pollAttempt, setPollAttempt] = useState<number>(0);
  const [error, setError] = useState<unknown>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  if (!activeProduct) {
    return (
      <div className="space-y-6">
        <StudioStepHeader activeStep={5} />
        <PageHeader
          eyebrow="Step 5 • Digital Fitting Room"
          title="Select a Store Garment First"
          subtitle="Choose a recommended garment from the store catalog before starting a virtual try-on session."
        />
        <div className="flex gap-3">
          <Button variant="primary" onClick={() => navigate('/studio/recommendations')}>
            Browse Top-3 Store Recommendations
          </Button>
          <Button variant="outline" onClick={() => navigate('/studio/upload')}>
            Upload Customer Photograph
          </Button>
        </div>
      </div>
    );
  }

  const mappedCategory = resolveSupportedTryOnCategory(
    activeProduct.category,
    activeProduct.subCategory
  );

  const handleGenerateTryOn = async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setError(null);
    setPollAttempt(0);
    setJobStatus('queued');

    try {
      recordAnalyticsEvent({
        eventType: 'tryon_requested',
        sessionId,
        productId: activeProduct.id,
      });

      const created = await createTryOnJob(
        {
          storeId: selectedStoreId,
          sessionId,
          productId: activeProduct.id,
          category: mappedCategory,
          personImageBase64: sanitizePersonImageBase64(portraitUrl),
        },
        controller.signal
      );

      setCurrentJobId(created.jobId);
      setJobStatus(created.status);

      const terminalRecord = await pollTryOnJobUntilTerminal({
        jobId: created.jobId,
        intervalMs: mode === 'demo' ? 400 : APP_CONFIG.tryOnPollIntervalMs,
        timeoutMs: APP_CONFIG.tryOnPollTimeoutMs,
        signal: controller.signal,
        onProgress: (rec, attempt) => {
          setJobStatus(rec.status);
          setPollAttempt(attempt);
        },
      });

      setActiveJob(terminalRecord.jobId, terminalRecord);

      if (terminalRecord.status === 'completed') {
        recordAnalyticsEvent({
          eventType: 'tryon_completed',
          sessionId,
          productId: activeProduct.id,
          jobId: terminalRecord.jobId,
        });
        navigate(`/studio/result/${terminalRecord.jobId}`);
      } else {
        setJobStatus('failed');
        recordAnalyticsEvent({
          eventType: 'tryon_failed',
          sessionId,
          productId: activeProduct.id,
          jobId: terminalRecord.jobId,
        });
        setError(
          new Error(
            terminalRecord.failureReason ||
              'Virtual try-on job reported a failed status from the AI worker.'
          )
        );
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setJobStatus('failed');
      setError(err);
    }
  };

  return (
    <div className="space-y-8">
      <StudioStepHeader activeStep={5} />

      <PageHeader
        eyebrow={`Step 5 • Digital Fitting Room (${currentStore.name})`}
        title="Virtual Try-On Synthesis Studio"
        subtitle="Verify your source portrait and selected garment below. Formal shirts automatically map to the 'tops' AI try-on category."
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_1fr_1.1fr]">
        {/* Card 1: Customer Portrait */}
        <div className="rounded border border-[#EAE1D7] bg-[#FFFCF8] p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#756B61]">
              1. Source Customer Portrait
            </span>
            <Button variant="ghost" size="sm" onClick={() => navigate('/studio/upload')}>
              Change Photo
            </Button>
          </div>
          <div className="overflow-hidden rounded border border-[#EAE1D7] bg-[#F5F0E9]">
            <img
              src={portraitUrl}
              alt="Customer source portrait"
              className="aspect-garment w-full object-cover"
            />
          </div>
        </div>

        {/* Card 2: Selected Store Garment */}
        <div className="rounded border border-[#EAE1D7] bg-[#FFFCF8] p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#756B61]">
              2. Selected Store Garment
            </span>
            <Button variant="ghost" size="sm" onClick={() => navigate('/studio/recommendations')}>
              Switch Garment
            </Button>
          </div>
          <div className="overflow-hidden rounded border border-[#EAE1D7] bg-[#F5F0E9]">
            <img
              src={resolveAssetUrl(activeProduct.imageUrl)}
              alt={activeProduct.name}
              className="aspect-garment w-full object-cover"
            />
          </div>
        </div>

        {/* Card 3: Fitting Room Controls & Async Job State */}
        <div className="flex flex-col justify-between rounded border border-[#EAE1D7] bg-[#F5F0E9] p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono-code text-xs text-[#756B61]">SKU: {activeProduct.sku}</span>
              <StatusBadge status="active" label={`CATEGORY: ${mappedCategory.toUpperCase()}`} />
            </div>

            <h2 className="font-editorial text-2xl font-semibold text-[#40382F]">
              {activeProduct.name}
            </h2>

            <p className="text-sm font-bold text-[#40382F]">
              ₹ {activeProduct.price.toLocaleString('en-IN')} • Size {selectedSize}
            </p>

            <div className="rounded border border-[#EAE1D7] bg-[#FFFCF8] p-3.5 text-xs leading-relaxed text-[#756B61]">
              <p className="font-semibold text-[#40382F]">Fitting Room Notice & Scope:</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  Generated images are <strong>visual styling previews</strong>, not exact guarantees
                  of real-life tailoring fit or fabric drape.
                </li>
                <li>
                  Each job synthesizes a single verified category (<strong>{mappedCategory}</strong>).
                  Simultaneous shirt + trouser multi-garment compositing is not claimed.
                </li>
              </ul>
            </div>

            {/* Asynchronous Job Status Box */}
            {jobStatus !== 'idle' && (
              <div
                role="status"
                aria-live="polite"
                data-testid="tryon-async-status-box"
                className="rounded border border-[#EAE1D7] bg-[#FFFCF8] p-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase tracking-wider text-[#40382F]">
                    Async Job Status:
                  </span>
                  <StatusBadge status={jobStatus} label={jobStatus.toUpperCase()} />
                </div>
                {currentJobId && (
                  <p className="mt-1.5 font-mono-code text-[11px] text-[#756B61]">
                    Job ID: {currentJobId} • Poll tick #{pollAttempt}
                  </p>
                )}
                <p className="mt-2 text-[#756B61]">
                  {jobStatus === 'queued' &&
                    'Job accepted (HTTP 202). Waiting in Redis queue for AI worker...'}
                  {jobStatus === 'processing' &&
                    'AI diffusion worker is aligning collar, shoulder seams, and lighting...'}
                  {jobStatus === 'completed' && 'Synthesis complete! Opening result comparison...'}
                  {jobStatus === 'failed' &&
                    'Virtual try-on job could not complete. Review the error below or retry.'}
                </p>
              </div>
            )}

            {Boolean(error) && (
              <ErrorState
                title="Asynchronous Virtual Try-On Failed"
                error={error}
                onRetry={handleGenerateTryOn}
              />
            )}
          </div>

          <div className="mt-6 space-y-3 border-t border-[#EAE1D7] pt-4">
            <Button
              size="lg"
              variant="primary"
              className="w-full"
              isLoading={jobStatus === 'queued' || jobStatus === 'processing'}
              onClick={() => {
                if (!selectedProduct) selectProduct(activeProduct);
                handleGenerateTryOn();
              }}
              data-testid="generate-tryon-btn"
            >
              {jobStatus === 'failed'
                ? 'Retry Virtual Try-On Job'
                : 'Generate Virtual Try-On Preview'}
            </Button>
          </div>
        </div>
      </div>

      {(() => {
        const hasValidCompletedResult =
          activeJobRecord?.status === 'completed' &&
          activeJobRecord.productId === activeProduct.id &&
          isValidTryOnImageUrl(activeJobRecord.resultImageUrl);

        const resultImgUrl = hasValidCompletedResult
          ? resolveAssetUrl(activeJobRecord.resultImageUrl)
          : mode === 'demo' || Boolean(error) || jobStatus === 'failed'
          ? createPersonPortraitSvgDataUrl('tryon-result', activeProduct.colorHex, activeProduct.name)
          : '';

        if (!hasValidCompletedResult && !(mode === 'demo' && activeJobRecord?.status === 'completed')) {
          return null;
        }
        if (!resultImgUrl) {
          return null;
        }

        const beforeImgUrl =
          (isValidTryOnImageUrl(activeJobRecord?.personImageUrl)
            ? resolveAssetUrl(activeJobRecord?.personImageUrl)
            : '') || portraitUrl;

        return (
          <section
            aria-label="Virtual Try-On Result Comparison"
            data-testid="tryon-inline-result-section"
            className="rounded border border-[#A85238] bg-[#FFFCF8] p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="typo-section-heading">
                Virtual Try-On Result • {activeProduct.name}
              </h3>
              {activeJobRecord?.jobId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/studio/result/${activeJobRecord.jobId}`)}
                >
                  Open Full Result Page
                </Button>
              )}
            </div>
            <BeforeAfterSlider
              beforeImageUrl={beforeImgUrl}
              afterImageUrl={resultImgUrl}
              beforeLabel="Original Portrait"
              afterLabel={`Virtual Try-On: ${activeProduct.name}`}
            />
          </section>
        );
      })()}
    </div>
  );
};
