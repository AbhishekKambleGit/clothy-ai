import React, { useState } from 'react';
import { Button } from '../ui/Primitives';

export interface BeforeAfterSliderProps {
  beforeImageUrl: string;
  afterImageUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeImageUrl,
  afterImageUrl,
  beforeLabel = 'Original Portrait',
  afterLabel = 'Virtual Try-On Preview',
}) => {
  const [position, setPosition] = useState(52);
  const [viewMode, setViewMode] = useState<'slider' | 'side-by-side'>('slider');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPosition((p) => Math.max(0, p - 5));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPosition((p) => Math.min(100, p + 5));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setPosition(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setPosition(100);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="typo-label">
          Comparison Mode ({viewMode === 'slider' ? 'Interactive Split Slider' : 'Side-by-Side View'})
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={viewMode === 'slider' ? 'primary' : 'outline'}
            onClick={() => setViewMode('slider')}
          >
            Interactive Slider
          </Button>
          <Button
            type="button"
            size="sm"
            variant={viewMode === 'side-by-side' ? 'primary' : 'outline'}
            onClick={() => setViewMode('side-by-side')}
          >
            Side-by-Side View
          </Button>
        </div>
      </div>

      {viewMode === 'slider' ? (
        <div className="space-y-3">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Before and after virtual try-on image comparison slider"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={position}
            onKeyDown={handleKeyDown}
            data-testid="before-after-slider"
            className="animate-page-enter relative mx-auto max-w-md overflow-hidden rounded-[6px] border border-[#EAE1D7] bg-[#F5F0E9] select-none focus:ring-2 focus:ring-[#A85238]"
          >
            <img
              src={afterImageUrl}
              alt={afterLabel}
              className="aspect-garment block w-full object-cover object-top"
            />
            <div
              className="absolute inset-0 overflow-hidden transition-[clip-path] duration-75"
              style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
            >
              <img
                src={beforeImageUrl}
                alt={beforeLabel}
                className="aspect-garment block w-full object-cover object-top"
              />
            </div>

            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#FFFFFF] shadow-xs"
              style={{ left: `${position}%` }}
            >
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#40382F] bg-[#FFFFFF] px-2 py-1 text-[10px] font-bold text-[#40382F] shadow-xs">
                ⇆
              </div>
            </div>

            <span className="absolute top-3 left-3 rounded-[4px] bg-[#FFFCF8]/95 px-2.5 py-1 text-[11px] font-medium text-[#40382F]">
              {beforeLabel}
            </span>
            <span className="absolute top-3 right-3 rounded-[4px] bg-[#A85238]/90 px-2.5 py-1 text-[11px] font-medium text-[#40382F]">
              {afterLabel}
            </span>
          </div>

          <div className="mx-auto flex max-w-md items-center gap-3">
            <span className="text-xs font-medium text-[#756B61]">Before</span>
            <input
              type="range"
              min={0}
              max={100}
              value={position}
              aria-label="Adjust comparison split percentage"
              onChange={(e) => setPosition(Number(e.target.value))}
              className="w-full accent-[#A85238] cursor-pointer"
            />
            <span className="text-xs font-medium text-[#756B61]">After</span>
          </div>
          <p className="typo-caption text-center">
            Use Left/Right arrow keys or drag the slider to compare your source portrait with the generated garment preview.
          </p>
        </div>
      ) : (
        <div className="animate-page-enter grid gap-4 sm:grid-cols-2" data-testid="side-by-side-comparison">
          <figure className="overflow-hidden rounded-[6px] border border-[#EAE1D7] bg-[#FFFFFF]">
            <img src={beforeImageUrl} alt={beforeLabel} className="aspect-garment w-full object-cover object-top" />
            <figcaption className="border-t border-[#EAE1D7] px-3 py-2 text-center text-xs font-semibold text-[#756B61]">
              {beforeLabel}
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-[6px] border border-[#A85238] bg-[#FFFFFF]">
            <img src={afterImageUrl} alt={afterLabel} className="aspect-garment w-full object-cover object-top" />
            <figcaption className="border-t border-[#EAE1D7] bg-[#FBEAE1] px-3 py-2 text-center text-xs font-semibold text-[#A85238]">
              {afterLabel}
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
};
