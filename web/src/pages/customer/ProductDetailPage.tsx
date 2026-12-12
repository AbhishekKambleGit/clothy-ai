import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchProductById } from '../../api/products';
import { resolveAssetUrl } from '../../config/env';
import { useStudioStore } from '../../store/useStudioStore';
import { ProductItem } from '../../types/domain';
import {
  Button,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatusBadge,
} from '../../components/ui/Primitives';

export const ProductDetailPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const { selectedProduct, selectedSize, selectProduct, setSelectedSize } = useStudioStore();

  const [product, setProduct] = useState<ProductItem | null>(
    selectedProduct?.id === productId ? selectedProduct : null
  );
  const [loading, setLoading] = useState(!product);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    setError(null);
    fetchProductById(productId)
      .then((item) => {
        setProduct(item);
        selectProduct(item);
      })
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  }, [productId, selectProduct]);

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  if (error || !product) {
    return (
      <div className="space-y-4">
        <ErrorState title="Could Not Load Garment Specification" error={error} />
        <Button variant="outline" onClick={() => navigate('/studio/recommendations')}>
          ← Back to Top-3 Recommendations
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="product-detail-view">
      <PageHeader
        eyebrow={`Garment Specification • SKU ${product.sku}`}
        title={product.name}
        subtitle={`${product.subCategory} • Mapped Virtual Try-On Category: ${product.category.toUpperCase()}`}
        actions={
          <Button variant="outline" onClick={() => navigate('/studio/recommendations')}>
            ← Back to Recommendations
          </Button>
        }
      />

      <div className="grid gap-8 rounded border border-[#EAE1D7] bg-[#FFFCF8] p-6 md:grid-cols-[380px_1fr]">
        <div className="overflow-hidden rounded border border-[#EAE1D7] bg-[#F5F0E9]">
          <img
            src={resolveAssetUrl(product.imageUrl)}
            alt={product.name}
            className="aspect-garment w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-2xl font-bold text-[#40382F]">
                {product.currency === 'INR' ? '₹' : product.currency}{' '}
                {product.price.toLocaleString('en-IN')}
              </span>
              <StatusBadge
                status={product.inStock && product.stockCount > 0 ? 'valid' : 'invalid'}
                label={
                  product.inStock && product.stockCount > 0
                    ? `${product.stockCount} Units Available in Store`
                    : 'Out of Stock'
                }
              />
            </div>

            <p className="text-sm leading-relaxed text-[#756B61]">{product.description}</p>

            <dl className="grid grid-cols-2 gap-4 border-y border-[#EAE1D7] py-4 text-xs">
              <div>
                <dt className="font-semibold uppercase tracking-wider text-[#756B61]">Fabric & Material</dt>
                <dd className="mt-1 font-medium text-[#40382F]">{product.material}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wider text-[#756B61]">Tailored Fit Block</dt>
                <dd className="mt-1 font-medium text-[#40382F]">{product.fitType}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wider text-[#756B61]">Colorway</dt>
                <dd className="mt-1 flex items-center gap-2 font-medium text-[#40382F]">
                  <span
                    className="inline-block h-3 w-3 rounded-full border border-black/20"
                    style={{ backgroundColor: product.colorHex }}
                  />
                  {product.colorName}
                </dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wider text-[#756B61]">Care Instructions</dt>
                <dd className="mt-1 font-medium text-[#40382F]">
                  {product.careInstructions || 'Dry clean or cold gentle wash.'}
                </dd>
              </div>
            </dl>

            {/* Size Selector */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#756B61]">
                Select Collar / Waist Size
              </p>
              <div className="flex flex-wrap gap-2">
                {product.availableSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`rounded border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selectedSize === size
                        ? 'border-[#A85238] bg-[#A85238] text-[#FFFCF8]'
                        : 'border-[#EAE1D7] bg-[#FFFCF8] text-[#40382F] hover:border-[#A85238]'
                    }`}
                  >
                    Size {size}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-4">
            <Button
              size="lg"
              variant="primary"
              disabled={!product.inStock || product.stockCount <= 0}
              onClick={() => {
                selectProduct(product, selectedSize);
                navigate('/studio/try-on');
              }}
            >
              Open in Digital Fitting Room →
            </Button>
            <Button variant="outline" onClick={() => navigate('/studio/recommendations')}>
              Compare Other Recommendations
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
