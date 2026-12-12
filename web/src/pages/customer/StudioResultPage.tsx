import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStudioStore } from '../../store/useStudioStore';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import { getTryOnJobStatus } from '../../api/tryon';
import { isValidTryOnImageUrl, resolveAssetUrl } from '../../config/env';
import { TryOnJobRecord } from '../../types/domain';
import { StudioStepHeader } from '../../components/studio/StudioStepHeader';
import { BeforeAfterSlider } from '../../components/studio/BeforeAfterSlider';
import {
  Button,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatusBadge,
} from '../../components/ui/Primitives';
import { createPersonPortraitSvgDataUrl } from '../../assets/garmentSilhouettes';

export const StudioResultPage: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const { mode } = useAppConfigStore();
  const {
    activeJobRecord,
    uploadedPreviewUrl,
    selectedProduct,
    resetSession,
  } = useStudioStore();

  const [job, setJob] = useState<TryOnJobRecord | null>(
    activeJobRecord?.jobId === jobId ? activeJobRecord : null
  );
  const [loading, setLoading] = useState(!job);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!jobId) return;
    if (
      activeJobRecord?.jobId === jobId &&
      activeJobRecord.status === 'completed' &&
      isValidTryOnImageUrl(activeJobRecord.resultImageUrl)
    ) {
      setJob(activeJobRecord);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    getTryOnJobStatus(jobId)
      .then((rec) => setJob(rec))
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  }, [jobId, activeJobRecord]);

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  if (error || !job) {
    return (
      <div className="space-y-6">
        <StudioStepHeader activeStep={5} />
        <ErrorState
          title="Try-On Result Unavailable or Expired"
          error={error || new Error(`Result for job ${jobId} could not be retrieved.`)}
          onRetry={() => jobId && getTryOnJobStatus(jobId).then(setJob).catch(setError)}
        />
        <div className="flex gap-3">
          <Button variant="primary" onClick={() => navigate('/studio/try-on')}>
            Return to Fitting Room
          </Button>
          <Button variant="outline" onClick={() => navigate('/studio/recommendations')}>
            Choose Another Recommendation
          </Button>
        </div>
      </div>
    );
  }

  const allowSvgFallback = mode === 'demo' || Boolean(error) || job.status === 'failed';
  const resolvedPersonUrl = isValidTryOnImageUrl(job.personImageUrl)
    ? resolveAssetUrl(job.personImageUrl)
    : '';
  const resolvedResultUrl = isValidTryOnImageUrl(job.resultImageUrl)
    ? resolveAssetUrl(job.resultImageUrl)
    : '';

  if (mode === 'live' && job.status === 'completed' && !resolvedResultUrl) {
    return (
      <div className="space-y-6">
        <StudioStepHeader activeStep={5} />
        <ErrorState
          title="Try-On Job Completed Without a Valid Result Image"
          error={new Error(`Backend returned job ${job.jobId} without a valid resultImageUrl.`)}
          onRetry={() => jobId && getTryOnJobStatus(jobId).then(setJob).catch(setError)}
        />
      </div>
    );
  }

  const beforeImg =
    resolvedPersonUrl ||
    uploadedPreviewUrl ||
    (allowSvgFallback ? createPersonPortraitSvgDataUrl('source') : '');
  const afterImg =
    resolvedResultUrl ||
    (allowSvgFallback
      ? createPersonPortraitSvgDataUrl(
          'tryon-result',
          selectedProduct?.colorHex || '#A85238',
          job.productName || selectedProduct?.name || 'Selected Store Garment'
        )
      : '');

  const handleDownload = () => {
    if (!job.downloadPermitted || !afterImg) return;
    const ext = afterImg.startsWith('data:image/svg+xml')
      ? 'svg'
      : afterImg.startsWith('data:image/jpeg') || afterImg.toLowerCase().endsWith('.jpg')
      ? 'jpg'
      : 'png';
    const link = document.createElement('a');
    link.href = afterImg;
    link.download = `clothy-tryon-${job.jobId}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8" data-testid="tryon-result-page">
      <StudioStepHeader activeStep={5} />

      <PageHeader
        eyebrow={`Virtual Try-On Complete • Job ${job.jobId}`}
        title={job.productName || selectedProduct?.name || 'Generated Studio Try-On Result'}
        subtitle="Use the interactive slider or side-by-side view to inspect your virtual try-on preview."
        actions={
          <div className="flex flex-wrap gap-2.5">
            {job.downloadPermitted && (
              <Button variant="outline" size="sm" onClick={handleDownload}>
                Download Preview Image
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/studio/try-on')}
            >
              Try Again
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/studio/recommendations')}
            >
              Choose Another Recommendation
            </Button>
          </div>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded border border-[#EAE1D7] bg-[#FFFCF8] p-6">
          <BeforeAfterSlider
            beforeImageUrl={beforeImg}
            afterImageUrl={afterImg}
            beforeLabel="Source Portrait"
            afterLabel="AI Try-On Result"
          />
        </div>

        <div className="space-y-6">
          <div className="rounded border border-[#EAE1D7] bg-[#F5F0E9] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono-code text-xs text-[#756B61]">
                SKU: {job.productSku || selectedProduct?.sku || 'RMW-SH-101'}
              </span>
              <StatusBadge status={job.status} label={job.status.toUpperCase()} />
            </div>

            <h3 className="font-editorial text-2xl font-semibold text-[#40382F]">
              {job.productName || selectedProduct?.name}
            </h3>

            {selectedProduct && (
              <p className="text-base font-bold text-[#40382F]">
                ₹ {selectedProduct.price.toLocaleString('en-IN')} • {selectedProduct.material}
              </p>
            )}

            <dl className="grid grid-cols-2 gap-3 border-t border-[#EAE1D7] pt-3 text-xs">
              <div>
                <dt className="text-[#756B61]">Garment Category</dt>
                <dd className="font-semibold uppercase text-[#40382F]">{job.productCategory}</dd>
              </div>
              <div>
                <dt className="text-[#756B61]">AI Model Pipeline</dt>
                <dd className="font-mono-code text-[11px] text-[#40382F]">
                  {job.modelName || 'clothy-vton-v2'}
                </dd>
              </div>
            </dl>

            <div className="space-y-2.5 border-t border-[#EAE1D7] pt-4">
              <Button
                variant="primary"
                className="w-full"
                onClick={() => navigate('/studio/recommendations')}
              >
                Try Another Store Recommendation
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  resetSession();
                  navigate('/studio/upload');
                }}
              >
                Start New Customer Session
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
