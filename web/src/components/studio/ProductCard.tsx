import React, { useState } from 'react';
import { ProductItem } from '../../types/domain';
import { Button, MatchScore, StatusBadge } from '../ui/Primitives';
import { isValidTryOnImageUrl, resolveAssetUrl } from '../../config/env';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import { createGarmentSvgDataUrl, createPersonPortraitSvgDataUrl } from '../../assets/garmentSilhouettes';

export interface ProductCardProps {
  product: ProductItem;
  rank?: 1 | 2 | 3;
  aiMatchScore?: number;
  skinToneHarmonyScore?: number;
  bodyFitScore?: number;
  recommendedSize?: string;
  matchExplanation?: string;
  tryOnPreviewUrl?: string;
  tryOnStatus?: 'queued' | 'processing' | 'completed' | 'failed';
  featured?: boolean;
  layout?: 'row' | 'card';
  isSelected?: boolean;
  onSelectTryOn: (product: ProductItem) => void;
  onInspectDetails: (product: ProductItem) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  rank,
  aiMatchScore,
  skinToneHarmonyScore = 95,
  bodyFitScore = 93,
  recommendedSize = '40 (M)',
  matchExplanation,
  tryOnPreviewUrl,
  tryOnStatus,
  featured = false,
  layout,
  isSelected = false,
  onSelectTryOn,
  onInspectDetails,
}) => {
  const { mode } = useAppConfigStore();
  const [imgError, setImgError] = useState(false);
  const [showGarmentOnly, setShowGarmentOnly] = useState(false);
  const isRowLayout = (layout ?? (featured ? 'row' : 'card')) === 'row';

  const garmentSrc = createGarmentSvgDataUrl(
    product.silhouetteType || 'formal-shirt',
    product.colorHex || '#FFFCF8',
    product.name,
    product.sku
  );

  const resolvedPreviewUrl = isValidTryOnImageUrl(tryOnPreviewUrl)
    ? resolveAssetUrl(tryOnPreviewUrl)
    : '';
  const resolvedProductImageUrl = resolveAssetUrl(product.imageUrl);

  const generatedTryOnSrc =
    resolvedPreviewUrl ||
    (mode === 'demo'
      ? createPersonPortraitSvgDataUrl('tryon-result', product.colorHex || '#A85238', product.name)
      : resolvedProductImageUrl || garmentSrc);

  const primaryVisualSrc = showGarmentOnly
    ? !imgError && resolvedProductImageUrl
      ? resolvedProductImageUrl
      : garmentSrc
    : generatedTryOnSrc;

  return (
    <article
      data-testid={`product-card-${product.id}`}
      className={`studio-surface-card studio-card-interactive group flex h-full flex-col overflow-hidden ${
        isRowLayout ? 'md:grid md:grid-cols-[280px_1fr] lg:grid-cols-[300px_1fr]' : ''
      } ${
        featured
          ? 'border-[#A85238]'
          : isSelected
          ? 'studio-card-selected'
          : ''
      }`}
    >
      <div className={`relative overflow-hidden bg-[#F5F0E9] ${isRowLayout ? 'md:h-full' : ''}`}>
        <img
          src={primaryVisualSrc}
          alt={`${product.name} Virtual Try-On Preview`}
          onError={() => setImgError(true)}
          className={`aspect-garment w-full object-cover object-top transition-transform duration-250 group-hover:scale-[1.02] ${
            isRowLayout ? 'md:h-full' : ''
          }`}
        />
        {rank && (
          <div
            className={`absolute top-3 left-3 rounded-[4px] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
              rank === 1 ? 'bg-[#A85238] text-[#FFFFFF]' : 'bg-[#EEF2E8] text-[#526344]'
            }`}
          >
            {rank === 1 ? '#1 Top Store Match' : `#${rank} Store Match`}
          </div>
        )}
        <button
          type="button"
          onClick={() => setShowGarmentOnly((v) => !v)}
          className="absolute bottom-3 right-3 rounded-[4px] border border-white/30 bg-[#FFFCF8]/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#A85238] transition-colors duration-150 hover:bg-[#FBEAE1] cursor-pointer"
        >
          {showGarmentOnly ? 'Show Try-On Preview' : 'Show Garment Silhouette'}
        </button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between p-5 md:p-6">
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-code text-xs text-[#756B61]">
              SKU: {product.sku} • {product.subCategory.toUpperCase()}
            </span>
            <MatchScore score={aiMatchScore} />
          </div>

          <h3 className={featured ? 'typo-section-heading' : 'typo-card-heading'}>
            {product.name}
          </h3>

          {/* Structured Tailoring & Biometric Attributes Grid */}
          <div className="grid grid-cols-2 gap-2.5 rounded-[5px] border border-[#EAE1D7] bg-[#F5F0E9]/70 p-3 text-xs sm:grid-cols-3">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#756B61]">
                Skin-Tone Harmony
              </span>
              <strong className="font-mono-code text-[#A85238] tabular-nums">
                {skinToneHarmonyScore}% Match
              </strong>
            </div>
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#756B61]">
                Body-Frame Drape
              </span>
              <strong className="font-mono-code text-[#286746] tabular-nums">
                {bodyFitScore}% Fit Index
              </strong>
            </div>
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#756B61]">
                Auto-Calibrated Size
              </span>
              <strong className="font-mono-code text-[#40382F]">Size {recommendedSize}</strong>
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#756B61]">
                Fabric Mill & Weave
              </span>
              <strong className="block truncate text-[#40382F]">{product.material}</strong>
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#756B61]">
                Tailoring Cut
              </span>
              <strong className="block truncate text-[#40382F]">{product.fitType}</strong>
            </div>
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#756B61]">
                Colorway & Stock
              </span>
              <strong className="block truncate text-[#40382F]">
                {product.colorName} ({product.stockCount} in stock)
              </strong>
            </div>
          </div>

          {matchExplanation && (
            <div className="rounded-[5px] border border-[#EAE1D7] bg-[#FBEAE1]/55 p-3 text-xs leading-relaxed text-[#40382F]">
              <span className="font-semibold uppercase tracking-wider text-[#A85238]">
                AI Biometric Styling Analysis:{' '}
              </span>
              {matchExplanation}
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE1D7] pt-4">
          <StatusBadge
            status={tryOnStatus ?? 'completed'}
            label={
              tryOnStatus === 'queued'
                ? 'QUEUED FOR YOUR PORTRAIT'
                : tryOnStatus === 'processing'
                ? 'SYNTHESIZING ON YOUR PORTRAIT...'
                : tryOnStatus === 'failed'
                ? 'TRY-ON FAILED'
                : 'VIRTUAL TRY-ON SYNTHESIZED'
            }
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => onSelectTryOn(product)}
              data-testid={`try-on-btn-${product.id}`}
            >
              Compare in Split Slider
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onInspectDetails(product)}
              data-testid={`details-btn-${product.id}`}
            >
              Tailoring Specs
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
};

export const ProductGrid: React.FC<{
  products: ProductItem[];
  onSelectTryOn: (product: ProductItem) => void;
  onInspectDetails: (product: ProductItem) => void;
}> = ({ products, onSelectTryOn, onInspectDetails }) => (
  <div className="grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {products.map((product) => (
      <ProductCard
        key={product.id}
        product={product}
        onSelectTryOn={onSelectTryOn}
        onInspectDetails={onInspectDetails}
      />
    ))}
  </div>
);
