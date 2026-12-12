import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import { fetchAdminDashboardSummary } from '../../api/stores';
import { AdminDashboardSummary } from '../../types/domain';
import {
  Button,
  DataTable,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatusBadge,
} from '../../components/ui/Primitives';

export const AdminDashboardPage: React.FC = () => {
  const { selectedStoreId, getCurrentStore, mode } = useAppConfigStore();
  const currentStore = getCurrentStore();

  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadSummary = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchAdminDashboardSummary(selectedStoreId)
      .then((res) => setSummary(res))
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  }, [selectedStoreId, mode]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  return (
    <div className="space-y-8" data-testid="admin-dashboard-page">
      <PageHeader
        eyebrow={`Store Operations Overview • ${currentStore.code}`}
        title={currentStore.name}
        subtitle={`Fact-based operational metrics for ${currentStore.city}. Production Live Mode never populates fabricated analytics.`}
        actions={
          <div className="flex flex-wrap gap-2.5">
            <Link to="/admin/catalog">
              <Button variant="primary" size="sm">
                Manage Catalog
              </Button>
            </Link>
            <Link to="/admin/try-ons">
              <Button variant="outline" size="sm">
                Inspect Try-On Queue
              </Button>
            </Link>
          </div>
        }
      />

      {loading && <LoadingSkeleton rows={3} />}

      {!loading && Boolean(error) && (
        <ErrorState
          title="Store Dashboard Service Unavailable"
          error={error}
          onRetry={loadSummary}
        />
      )}

      {!loading && !error && summary && (
        <>
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {[
              { label: 'Catalog Products', value: summary.catalogProductCount },
              { label: 'Active In-Stock', value: summary.activeProductCount },
              { label: 'Total Try-On Jobs', value: summary.totalTryOnJobs },
              { label: 'Completed Jobs', value: summary.completedTryOnJobs },
              { label: 'Failed Jobs', value: summary.failedTryOnJobs },
              { label: 'Recommendation Events', value: summary.recommendationEventsCount },
            ].map((stat) => (
              <div
                key={stat.label}
                className="studio-surface-card flex flex-col justify-between p-4"
              >
                <p className="typo-label text-[11px]">{stat.label}</p>
                <p className="typo-metric mt-3">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="grid items-start gap-8 lg:grid-cols-2">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="typo-section-heading">
                  Recent Virtual Try-On Jobs
                </h2>
                <Link to="/admin/try-ons" className="text-xs font-semibold text-[#A85238] hover:underline">
                  View All →
                </Link>
              </div>
              <DataTable
                rowKey={(r) => r.jobId}
                data={summary.recentJobs}
                emptyMessage="No try-on jobs recorded for this store yet."
                columns={[
                  {
                    key: 'jobId',
                    header: 'Job ID',
                    render: (r) => <span className="font-mono-code text-xs">{r.jobId}</span>,
                  },
                  {
                    key: 'product',
                    header: 'Garment',
                    render: (r) => (
                      <div>
                        <p className="font-medium text-[#40382F]">{r.productName || r.productId}</p>
                        <p className="font-mono-code text-[11px] text-[#756B61]">{r.productSku}</p>
                      </div>
                    ),
                  },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (r) => <StatusBadge status={r.status} />,
                  },
                ]}
              />
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="typo-section-heading">
                  Recent Store Recommendation Logs
                </h2>
                <Link to="/admin/recommendations" className="text-xs font-semibold text-[#A85238] hover:underline">
                  View All →
                </Link>
              </div>
              <DataTable
                rowKey={(r) => r.id}
                data={summary.recentRecommendations}
                emptyMessage="No recommendation events recorded for this store yet."
                columns={[
                  {
                    key: 'rank',
                    header: 'Rank',
                    render: (r) => <span className="font-bold text-[#A85238]">#{r.rank}</span>,
                  },
                  {
                    key: 'product',
                    header: 'Recommended Garment',
                    render: (r) => (
                      <div>
                        <p className="font-medium text-[#40382F]">{r.productName}</p>
                        <p className="font-mono-code text-[11px] text-[#756B61]">{r.productSku}</p>
                      </div>
                    ),
                  },
                  {
                    key: 'score',
                    header: 'Match Score',
                    render: (r) => <span className="font-mono-code tabular-nums">{r.aiMatchScore}/100</span>,
                  },
                ]}
              />
            </section>
          </div>
        </>
      )}
    </div>
  );
};
