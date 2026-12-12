import React from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CustomerLayout, AdminLayout } from './components/layout/AppLayouts';
import { LandingPage } from './pages/customer/LandingPage';
import { StudioUploadPage } from './pages/customer/StudioUploadPage';
import { StudioRecommendationsPage } from './pages/customer/StudioRecommendationsPage';
import { ProductDetailPage } from './pages/customer/ProductDetailPage';
import { StudioTryOnPage } from './pages/customer/StudioTryOnPage';
import { StudioResultPage } from './pages/customer/StudioResultPage';
import {
  AdminLoginPage,
  AdminRegisterPage,
  AdminRouteGuard,
} from './pages/admin/AdminAuthPages';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminCatalogPage } from './pages/admin/AdminCatalogPage';
import {
  AdminFabricsPage,
  AdminDesignsPage,
  AdminRecommendationsPage,
  AdminTryOnsPage,
  AdminAnalyticsPage,
} from './pages/admin/AdminFabricsAndDesignsPages';
import { NotFoundPage } from './pages/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const CustomerShellOutlet: React.FC = () => (
  <CustomerLayout>
    <Outlet />
  </CustomerLayout>
);

const ProtectedAdminShellOutlet: React.FC = () => (
  <AdminRouteGuard>
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  </AdminRouteGuard>
);

export const AppRoutes: React.FC = () => (
  <Routes>
    {/* Customer Fashion Studio Routes */}
    <Route element={<CustomerShellOutlet />}>
      <Route path="/" element={<LandingPage />} />
      <Route path="/studio" element={<Navigate to="/studio/upload" replace />} />
      <Route path="/studio/upload" element={<StudioUploadPage />} />
      <Route path="/studio/recommendations" element={<StudioRecommendationsPage />} />
      <Route path="/studio/product/:productId" element={<ProductDetailPage />} />
      <Route path="/studio/try-on" element={<StudioTryOnPage />} />
      <Route path="/studio/result/:jobId" element={<StudioResultPage />} />
    </Route>

    {/* Separate Store Owner / Admin Authentication Routes */}
    <Route path="/admin/login" element={<AdminLoginPage />} />
    <Route path="/admin/register" element={<AdminRegisterPage />} />

    {/* Protected Store Management Dashboard Routes */}
    <Route element={<ProtectedAdminShellOutlet />}>
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
      <Route path="/admin/catalog" element={<AdminCatalogPage />} />
      <Route path="/admin/fabrics" element={<AdminFabricsPage />} />
      <Route path="/admin/designs" element={<AdminDesignsPage />} />
      <Route path="/admin/recommendations" element={<AdminRecommendationsPage />} />
      <Route path="/admin/try-ons" element={<AdminTryOnsPage />} />
      <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
    </Route>

    {/* Fallback 404 */}
    <Route
      path="*"
      element={
        <CustomerLayout>
          <NotFoundPage />
        </CustomerLayout>
      }
    />
  </Routes>
);

export const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
