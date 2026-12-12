import React, { useEffect, useState, useCallback } from 'react';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import { fetchStoreProducts, createOrUpdateCatalogProduct } from '../../api/products';
import { resolveAssetUrl } from '../../config/env';
import { GarmentCategory, ProductItem } from '../../types/domain';
import {
  Button,
  DataTable,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Pagination,
  Select,
  StatusBadge,
} from '../../components/ui/Primitives';
import { useToastStore } from '../../store/useToastStore';

export const AdminCatalogPage: React.FC = () => {
  const { selectedStoreId, getCurrentStore, mode } = useAppConfigStore();
  const currentStore = getCurrentStore();
  const { addToast } = useToastStore();

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<GarmentCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'price_asc' | 'price_desc' | 'stock'>('name');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const [modalOpen, setModalOpen] = useState(false);
  const [formSku, setFormSku] = useState('');
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('2500');
  const [formCategory, setFormCategory] = useState<GarmentCategory>('tops');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<unknown>(null);

  const loadCatalog = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchStoreProducts({
      storeId: selectedStoreId,
      category: categoryFilter,
      search,
    })
      .then((items) => setProducts(items))
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  }, [selectedStoreId, categoryFilter, search, mode]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const sortedProducts = [...products].sort((a, b) => {
    if (sortBy === 'price_asc') return a.price - b.price;
    if (sortBy === 'price_desc') return b.price - a.price;
    if (sortBy === 'stock') return b.stockCount - a.stockCount;
    return a.name.localeCompare(b.name);
  });

  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / pageSize));
  const paginatedProducts = sortedProducts.slice((page - 1) * pageSize, page * pageSize);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      await createOrUpdateCatalogProduct({
        sku: formSku,
        name: formName,
        price: Number(formPrice),
        category: formCategory,
      });
      addToast({
        title: 'Product Saved',
        description: `${formName} (${formSku}) synced with store catalog.`,
        variant: 'success',
      });
      setModalOpen(false);
      loadCatalog();
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Ready-Made Garment Inventory • ${currentStore.name}`}
        title="Store Catalog Management"
        subtitle="Manage ready-to-wear shirts, kurtas, bandhgalas, and trousers eligible for AI catalog matching."
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setSaveError(null);
              setModalOpen(true);
            }}
          >
            + Add Ready-Made Product
          </Button>
        }
      />

      {/* Search, Category Filter & Sorting Controls */}
      <div className="grid gap-4 rounded border border-[#EAE1D7] bg-[#F5F0E9] p-4 sm:grid-cols-3">
        <Input
          label="Search Name, SKU, or Material"
          placeholder="e.g. Giza, RMW-SH-101, Linen..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <Select
          label="Garment Category"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value as GarmentCategory | 'all');
            setPage(1);
          }}
          options={[
            { value: 'all', label: 'All Categories' },
            { value: 'tops', label: 'Tops (Shirts, Jackets, Kurtas)' },
            { value: 'bottoms', label: 'Bottoms (Tailored Trousers)' },
            { value: 'one-pieces', label: 'One-Pieces' },
          ]}
        />
        <Select
          label="Sort Inventory"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          options={[
            { value: 'name', label: 'Alphabetical (A–Z)' },
            { value: 'price_asc', label: 'Price: Low to High' },
            { value: 'price_desc', label: 'Price: High to Low' },
            { value: 'stock', label: 'Available Stock: High to Low' },
          ]}
        />
      </div>

      {loading && <LoadingSkeleton rows={4} />}

      {!loading && Boolean(error) && (
        <ErrorState
          title="Could Not Load Store Catalog"
          error={error}
          onRetry={loadCatalog}
        />
      )}

      {!loading && !error && (
        <>
          <DataTable
            rowKey={(p) => p.id}
            data={paginatedProducts}
            emptyMessage="No ready-made garments matched your filter in this store."
            columns={[
              {
                key: 'preview',
                header: 'Garment',
                render: (p) => (
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveAssetUrl(p.imageUrl)}
                      alt={p.name}
                      className="h-14 w-11 rounded border border-[#EAE1D7] object-cover"
                    />
                    <div>
                      <p className="font-semibold text-[#40382F]">{p.name}</p>
                      <p className="text-xs text-[#756B61]">{p.material}</p>
                    </div>
                  </div>
                ),
              },
              {
                key: 'sku',
                header: 'SKU & Category',
                render: (p) => (
                  <div>
                    <span className="font-mono-code text-xs font-semibold">{p.sku}</span>
                    <p className="text-[11px] uppercase text-[#756B61]">{p.category}</p>
                  </div>
                ),
              },
              {
                key: 'price',
                header: 'Price (INR)',
                render: (p) => (
                  <span className="font-semibold">₹ {p.price.toLocaleString('en-IN')}</span>
                ),
              },
              {
                key: 'stock',
                header: 'Store Stock',
                render: (p) => (
                  <span className="font-mono-code text-xs">
                    {p.stockCount} units
                  </span>
                ),
              },
              {
                key: 'status',
                header: 'Status',
                render: (p) => (
                  <StatusBadge
                    status={p.isActive && p.inStock ? 'active' : 'inactive'}
                    label={p.isActive && p.inStock ? 'Active' : 'Inactive'}
                  />
                ),
              },
            ]}
          />
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add / Update Catalog Garment"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <Input
            label="Product SKU"
            required
            placeholder="RMW-SH-205"
            value={formSku}
            onChange={(e) => setFormSku(e.target.value)}
          />
          <Input
            label="Garment Title"
            required
            placeholder="Imperial White Sea Island Cotton Shirt"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Price (INR)"
              type="number"
              min="1"
              required
              value={formPrice}
              onChange={(e) => setFormPrice(e.target.value)}
            />
            <Select
              label="Try-On Category"
              value={formCategory}
              onChange={(e) => setFormCategory(e.target.value as GarmentCategory)}
              options={[
                { value: 'tops', label: 'Tops (Shirts / Kurtas)' },
                { value: 'bottoms', label: 'Bottoms (Trousers)' },
              ]}
            />
          </div>

          {Boolean(saveError) && (
            <ErrorState title="Catalog Write Action Blocked or Unavailable" error={saveError} />
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={saving}>
              Save to Store Catalog
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
