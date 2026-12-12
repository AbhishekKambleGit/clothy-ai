import React, { useEffect, useState, useCallback } from 'react';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import {
  fetchStoreFabrics,
  fetchStoreDesigns,
  fetchAdminRecommendationsLog,
  fetchAdminTryOnJobs,
} from '../../api/stores';
import { fetchStoreAnalyticsEvents } from '../../api/analytics';
import {
  FabricSwatchItem,
  GarmentDesignTemplate,
  AdminRecommendationRecord,
  TryOnJobRecord,
  TryOnJobStatus,
  AnalyticsEventRecord,
} from '../../types/domain';
import {
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  PageHeader,
  StatusBadge,
} from '../../components/ui/Primitives';
import { GarmentIllustration } from '../../assets/garmentSilhouettes';

// --- 5.4 Fabric Library Page ---
export const AdminFabricsPage: React.FC = () => {
  const { selectedStoreId, getCurrentStore, mode } = useAppConfigStore();
  const currentStore = getCurrentStore();
  const [fabrics, setFabrics] = useState<FabricSwatchItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchStoreFabrics(selectedStoreId)
      .then(setFabrics)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [selectedStoreId, mode]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = fabrics.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.material.toLowerCase().includes(search.toLowerCase()) ||
      f.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Cut-Piece & Mill Swatch Inventory • ${currentStore.name}`}
        title="Fabric & Cut-Piece Library"
        subtitle="Manage unstitched shirting and suiting rolls distinctly from ready-made garments. Note: Raw fabric rolls are cataloged for bespoke tailoring orders and do not claim direct unstitched-fabric AI draping."
      />

      <div className="max-w-md">
        <Input
          label="Filter Swatches by Mill, Material, or Code"
          placeholder="e.g. Giza, Linen, Merino..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && <LoadingSkeleton rows={3} />}
      {!loading && Boolean(error) && (
        <ErrorState title="Fabric Library Endpoint Unavailable" error={error} onRetry={load} />
      )}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          title="No Fabric Swatches Found"
          description="No unstitched fabric rolls matched your search filter."
        />
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((swatch) => (
            <div
              key={swatch.id}
              className="flex flex-col justify-between rounded border border-[#EAE1D7] bg-[#FFFCF8] p-5"
            >
              <div className="space-y-3">
                <div
                  className="h-28 w-full rounded border border-[#EAE1D7] shadow-inner"
                  style={{
                    backgroundColor: swatch.colorHex,
                    backgroundImage:
                      'repeating-linear-gradient(45deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 2px, transparent 2px, transparent 6px)',
                  }}
                  aria-label={`${swatch.colorName} fabric swatch`}
                />
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-code text-[#756B61]">{swatch.code}</span>
                  <StatusBadge
                    status={swatch.inStock ? 'active' : 'inactive'}
                    label={`${swatch.stockMeters}m Roll`}
                  />
                </div>
                <h3 className="font-editorial text-xl font-semibold text-[#40382F]">
                  {swatch.name}
                </h3>
                <p className="text-xs text-[#756B61]">
                  <strong>Material:</strong> {swatch.material} ({swatch.weightGsm} GSM)
                </p>
                <p className="text-xs text-[#756B61]">
                  <strong>Weave:</strong> {swatch.texturePattern}
                </p>
              </div>
              <div className="mt-4 border-t border-[#EAE1D7] pt-3">
                <p className="text-sm font-bold text-[#40382F]">
                  ₹ {swatch.pricePerMeter.toLocaleString('en-IN')} / meter
                </p>
                <p className="mt-1 text-[11px] text-[#756B61]">{swatch.notes}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// --- 5.5 Garment Design Library Page ---
export const AdminDesignsPage: React.FC = () => {
  const { selectedStoreId, getCurrentStore, mode } = useAppConfigStore();
  const currentStore = getCurrentStore();
  const [designs, setDesigns] = useState<GarmentDesignTemplate[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchStoreDesigns(selectedStoreId)
      .then(setDesigns)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [selectedStoreId, mode]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = designs.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Bespoke Pattern Blocks • ${currentStore.name}`}
        title="Garment Design Template Library"
        subtitle="Reference tailoring silhouettes, collar blocks, and cuff specifications used by the store."
      />

      <div className="max-w-md">
        <Input
          label="Search Design Templates"
          placeholder="e.g. Windsor, Mandarin, Gurkha..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && <LoadingSkeleton rows={3} />}
      {!loading && Boolean(error) && (
        <ErrorState title="Design Templates Endpoint Unavailable" error={error} onRetry={load} />
      )}

      {!loading && !error && (
        <div className="grid gap-6 md:grid-cols-3">
          {filtered.map((d) => (
            <div
              key={d.id}
              className="flex flex-col justify-between rounded border border-[#EAE1D7] bg-[#FFFCF8] p-5"
            >
              <div className="space-y-3">
                <div className="overflow-hidden rounded border border-[#EAE1D7]">
                  <GarmentIllustration
                    silhouette={d.previewSilhouette}
                    colorHex="#FAF6EE"
                    label={d.name}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-xs text-[#756B61]">{d.code}</span>
                  <StatusBadge status="active" label={d.category.toUpperCase()} />
                </div>
                <h3 className="font-editorial text-2xl font-semibold text-[#40382F]">{d.name}</h3>
                <p className="text-xs text-[#756B61]">{d.description}</p>
                <dl className="space-y-1 border-t border-[#EAE1D7] pt-2 text-xs text-[#756B61]">
                  {d.collarStyle && (
                    <div>
                      <strong>Collar/Waist:</strong> {d.collarStyle}
                    </div>
                  )}
                  {d.cuffStyle && (
                    <div>
                      <strong>Cuff/Hem:</strong> {d.cuffStyle}
                    </div>
                  )}
                  <div>
                    <strong>Fit Profile:</strong> {d.fitProfile}
                  </div>
                </dl>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// --- 5.6 Recommendations Management Page ---
export const AdminRecommendationsPage: React.FC = () => {
  const { selectedStoreId, getCurrentStore, mode } = useAppConfigStore();
  const currentStore = getCurrentStore();
  const [records, setRecords] = useState<AdminRecommendationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchAdminRecommendationsLog(selectedStoreId)
      .then(setRecords)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [selectedStoreId, mode]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`AI Matching Audit Trail • ${currentStore.name}`}
        title="Recommendations Management Log"
        subtitle="Audit store-specific recommendations, similarity scores, and customer try-on selections."
      />

      {loading && <LoadingSkeleton rows={4} />}
      {!loading && Boolean(error) && (
        <ErrorState title="Recommendations Audit Endpoint Unavailable" error={error} onRetry={load} />
      )}

      {!loading && !error && (
        <DataTable
          rowKey={(r) => r.id}
          data={records}
          emptyMessage="No recommendation sessions recorded for this store."
          columns={[
            {
              key: 'session',
              header: 'Session ID',
              render: (r) => <span className="font-mono-code text-xs">{r.sessionId}</span>,
            },
            {
              key: 'rank',
              header: 'Rank',
              render: (r) => <span className="font-bold text-[#A85238]">#{r.rank}</span>,
            },
            {
              key: 'product',
              header: 'Product Chosen',
              render: (r) => (
                <div>
                  <p className="font-semibold">{r.productName}</p>
                  <p className="font-mono-code text-xs text-[#756B61]">{r.productSku}</p>
                </div>
              ),
            },
            {
              key: 'score',
              header: 'Similarity Score',
              render: (r) => <span className="font-mono-code">{r.aiMatchScore}/100</span>,
            },
            {
              key: 'reason',
              header: 'Recorded Match Explanation',
              render: (r) => <span className="text-xs text-[#756B61]">{r.recordedReason}</span>,
            },
            {
              key: 'time',
              header: 'Timestamp',
              render: (r) => (
                <span className="font-mono-code text-xs text-[#756B61]">
                  {new Date(r.createdAt).toLocaleString()}
                </span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
};

// --- 5.7 Try-On Job Management Page ---
export const AdminTryOnsPage: React.FC = () => {
  const { selectedStoreId, getCurrentStore, mode } = useAppConfigStore();
  const currentStore = getCurrentStore();
  const [jobs, setJobs] = useState<TryOnJobRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<TryOnJobStatus | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchAdminTryOnJobs(selectedStoreId)
      .then(setJobs)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [selectedStoreId, mode]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = jobs.filter((j) =>
    statusFilter === 'all' ? true : j.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Asynchronous Worker Queue • ${currentStore.name}`}
        title="Virtual Try-On Job Monitor"
        subtitle="Inspect queued, processing, completed, and failed AI virtual try-on jobs scoped to the active store."
        actions={
          <div className="flex flex-wrap gap-2">
            {(['all', 'queued', 'processing', 'completed', 'failed'] as const).map((st) => (
              <Button
                key={st}
                size="sm"
                variant={statusFilter === st ? 'primary' : 'outline'}
                onClick={() => setStatusFilter(st)}
              >
                {st.toUpperCase()}
              </Button>
            ))}
          </div>
        }
      />

      {loading && <LoadingSkeleton rows={4} />}
      {!loading && Boolean(error) && (
        <ErrorState title="Try-On Jobs Endpoint Unavailable" error={error} onRetry={load} />
      )}

      {!loading && !error && (
        <DataTable
          rowKey={(j) => j.jobId}
          data={filtered}
          emptyMessage={`No try-on jobs with status '${statusFilter}' found for this store.`}
          columns={[
            {
              key: 'jobId',
              header: 'Job Identifier',
              render: (j) => <span className="font-mono-code text-xs font-semibold">{j.jobId}</span>,
            },
            {
              key: 'product',
              header: 'Selected Product',
              render: (j) => (
                <div>
                  <p className="font-medium">{j.productName || j.productId}</p>
                  <p className="font-mono-code text-xs text-[#756B61]">
                    {j.productSku} • {j.productCategory}
                  </p>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Current Status',
              render: (j) => <StatusBadge status={j.status} />,
            },
            {
              key: 'model',
              header: 'AI Worker / Notes',
              render: (j) => (
                <div className="text-xs">
                  <p className="font-mono-code text-[#756B61]">{j.modelName || 'vton-worker'}</p>
                  {j.failureReason && (
                    <p className="mt-1 font-medium text-[#B42335]">{j.failureReason}</p>
                  )}
                </div>
              ),
            },
            {
              key: 'timestamps',
              header: 'Created / Completed',
              render: (j) => (
                <div className="font-mono-code text-[11px] text-[#756B61]">
                  <div>In: {new Date(j.createdAt).toLocaleTimeString()}</div>
                  {j.completedAt && <div>Out: {new Date(j.completedAt).toLocaleTimeString()}</div>}
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
};

// --- 5.8 Store Analytics Page ---
export const AdminAnalyticsPage: React.FC = () => {
  const { selectedStoreId, getCurrentStore, mode } = useAppConfigStore();
  const currentStore = getCurrentStore();
  const [events, setEvents] = useState<AnalyticsEventRecord[]>([]);
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchStoreAnalyticsEvents({ storeId: selectedStoreId, dateRange })
      .then(setEvents)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [selectedStoreId, dateRange, mode]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = {
    recommendation_view: events.filter((e) => e.eventType === 'recommendation_view').length,
    recommendation_click: events.filter((e) => e.eventType === 'recommendation_click').length,
    tryon_requested: events.filter((e) => e.eventType === 'tryon_requested').length,
    tryon_completed: events.filter((e) => e.eventType === 'tryon_completed').length,
    tryon_failed: events.filter((e) => e.eventType === 'tryon_failed').length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Verified Telemetry • ${currentStore.name}`}
        title="Store Studio Event Analytics"
        subtitle="Displays only recorded studio telemetry events (recommendation_view, recommendation_click, tryon_requested, tryon_completed, tryon_failed). Never claims unmeasured ROI or revenue uplift."
        actions={
          <div className="flex gap-2">
            {(['7d', '30d', '90d', 'all'] as const).map((rng) => (
              <Button
                key={rng}
                size="sm"
                variant={dateRange === rng ? 'primary' : 'outline'}
                onClick={() => setDateRange(rng)}
              >
                {rng.toUpperCase()}
              </Button>
            ))}
          </div>
        }
      />

      {loading && <LoadingSkeleton rows={3} />}
      {!loading && Boolean(error) && (
        <ErrorState title="Analytics Telemetry Endpoint Unavailable" error={error} onRetry={load} />
      )}

      {!loading && !error && events.length === 0 && (
        <EmptyState
          title="No Analytics Events Recorded Yet"
          description="As customers view recommendations and request virtual try-ons in this store, telemetry events (recommendation_view, recommendation_click, tryon_requested, tryon_completed, tryon_failed) will populate here."
        />
      )}

      {!loading && !error && events.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-5">
            {Object.entries(counts).map(([eventKey, count]) => (
              <div
                key={eventKey}
                className="rounded border border-[#EAE1D7] bg-[#FFFCF8] p-4"
              >
                <p className="font-mono-code text-[11px] font-semibold text-[#A85238]">
                  {eventKey}
                </p>
                <p className="mt-2 font-editorial text-3xl font-bold text-[#40382F]">{count}</p>
              </div>
            ))}
          </div>

          <DataTable
            rowKey={(e) => e.id}
            data={events}
            columns={[
              {
                key: 'eventType',
                header: 'Event Type',
                render: (e) => (
                  <span className="font-mono-code text-xs font-semibold text-[#A85238]">
                    {e.eventType}
                  </span>
                ),
              },
              {
                key: 'sessionId',
                header: 'Session ID',
                render: (e) => <span className="font-mono-code text-xs">{e.sessionId}</span>,
              },
              {
                key: 'productId',
                header: 'Product / Job Reference',
                render: (e) => (
                  <span className="font-mono-code text-xs text-[#756B61]">
                    {e.productId || '—'} {e.jobId ? `(${e.jobId})` : ''}
                  </span>
                ),
              },
              {
                key: 'timestamp',
                header: 'Recorded At',
                render: (e) => (
                  <span className="font-mono-code text-xs text-[#756B61]">
                    {new Date(e.timestamp).toLocaleString()}
                  </span>
                ),
              },
            ]}
          />
        </>
      )}
    </div>
  );
};
