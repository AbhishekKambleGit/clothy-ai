import { Brand } from '../ui/Brand';
import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import { useAuthStore } from '../../store/useAuthStore';
import { checkBackendHealth } from '../../api/health';
import { Button, StatusBadge, ToastContainer } from '../ui/Primitives';
import { PageTransition } from '../animations/MotionPrimitives';

export const StoreSwitcher: React.FC<{ isAdminScope?: boolean }> = ({ isAdminScope = false }) => {
  const { stores, selectedStoreId, setSelectedStoreId } = useAppConfigStore();
  const { adminUser } = useAuthStore();

  const visibleStores =
    isAdminScope && adminUser?.authorizedStoreIds?.length
      ? stores.filter((s) => adminUser.authorizedStoreIds.includes(s.id))
      : stores;

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="tenant-store-switcher" className="sr-only">
        Select Active Retail Store
      </label>
      <select
        id="tenant-store-switcher"
        data-testid="store-switcher-select"
        value={selectedStoreId}
        onChange={(e) => setSelectedStoreId(e.target.value)}
        className="h-9 max-w-[240px] truncate rounded-[5px] border border-[#EAE1D7] bg-[#FFFFFF] px-3 text-xs font-medium text-[#40382F] transition-colors duration-150 hover:border-[#D4C3B4] focus:border-[#A85238] focus:outline-none"
        title="Active Store Catalog Context (x-store-id)"
      >
        {visibleStores.map((store) => (
          <option key={store.id} value={store.id}>
            {store.name} ({store.city})
          </option>
        ))}
      </select>
    </div>
  );
};

export const ModeAndHealthBar: React.FC = () => {
  const { mode, setMode, healthStatus, getCurrentStore } = useAppConfigStore();
  const currentStore = getCurrentStore();

  useEffect(() => {
    checkBackendHealth();
  }, []);

  return (
    <div
      className={`border-b px-4 py-2 text-xs transition-colors duration-200 ${
        mode === 'demo'
          ? 'border-[#EAE1D7] bg-[#FBEAE1] text-[#A85238]'
          : 'border-[#EAE1D7] bg-[#EEF2E8] text-[#526344]'
      }`}
    >
      <div className="layout-container flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'demo' ? (
            <span
              data-testid="demo-mode-banner"
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#A85238]"
            >
              ● DEMO STUDIO — SAMPLE DATA · NO LIVE WRITES
            </span>
          ) : (
            <span
              data-testid="live-mode-banner"
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#E0E8D8] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#526344]"
            >
              ● LIVE STUDIO
            </span>
          )}
          <span className="hidden text-[#756B61] sm:inline">
            Active Store: <strong>{currentStore.name}</strong> ({currentStore.code})
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-code text-[11px] text-[#756B61] tabular-nums">
            Studio connection:{' '}
            {healthStatus.healthy
              ? `ONLINE (${healthStatus.latencyMs ?? 0}ms)`
              : 'Offline'}
          </span>
          <button
            type="button"
            data-testid="toggle-app-mode-btn"
            onClick={() => setMode(mode === 'live' ? 'demo' : 'live')}
            className="rounded-[4px] border border-[#D4C3B4] bg-white/70 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#526344] transition-colors duration-150 hover:bg-white cursor-pointer"
          >
            Switch to {mode === 'live' ? 'Demo Mode' : 'Live Mode'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const CustomerLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFCF8] text-[#40382F]">
      <ModeAndHealthBar />
      <header className="sticky top-0 z-30 border-b border-[#EAE1D7] bg-[#FFFCF8]/95 backdrop-blur-xs">
        <div className="layout-container flex min-h-[88px] items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="shrink-0"><Brand /></Link>
            <nav aria-label="Customer Studio Navigation" className="hidden items-center gap-6 xl:flex">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `py-1 text-xs font-semibold uppercase tracking-wider transition-colors duration-150 ${
                    isActive
                      ? 'border-b-2 border-[#A85238] text-[#A85238]'
                      : 'text-[#756B61] hover:text-[#40382F]'
                  }`
                }
              >
                Overview
              </NavLink>
              <NavLink
                to="/studio/upload"
                className={({ isActive }) =>
                  `py-1 text-xs font-semibold uppercase tracking-wider transition-colors duration-150 ${
                    isActive || location.pathname === '/studio'
                      ? 'border-b-2 border-[#A85238] text-[#A85238]'
                      : 'text-[#756B61] hover:text-[#40382F]'
                  }`
                }
              >
                Virtual Fitting Studio
              </NavLink>
              <NavLink
                to="/studio/recommendations"
                className={({ isActive }) =>
                  `py-1 text-xs font-semibold uppercase tracking-wider transition-colors duration-150 ${
                    isActive
                      ? 'border-b-2 border-[#A85238] text-[#A85238]'
                      : 'text-[#756B61] hover:text-[#40382F]'
                  }`
                }
              >
                Store Recommendations
              </NavLink>
              <NavLink
                to="/studio/try-on"
                className={({ isActive }) =>
                  `py-1 text-xs font-semibold uppercase tracking-wider transition-colors duration-150 ${
                    isActive
                      ? 'border-b-2 border-[#A85238] text-[#A85238]'
                      : 'text-[#756B61] hover:text-[#40382F]'
                  }`
                }
              >
                Fitting Room
              </NavLink>
            </nav>
          </div>

          <div className="hidden items-center gap-3 xl:flex">
            <StoreSwitcher />
            <Link to="/admin/dashboard">
              <Button variant="outline" size="sm">
                Store Owner Portal
              </Button>
            </Link>
          </div>

          <button
            type="button"
            aria-label="Toggle mobile navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="h-9 rounded-[5px] border border-[#EAE1D7] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#40382F] xl:hidden cursor-pointer"
          >
            {mobileMenuOpen ? '✕ Close' : '☰ Menu'}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="animate-page-enter space-y-3 border-t border-[#EAE1D7] bg-[#FFFFFF] px-4 py-4 xl:hidden">
            <div className="flex flex-col gap-2.5 text-sm font-medium text-[#40382F]">
              <Link to="/" onClick={() => setMobileMenuOpen(false)}>
                Studio Overview
              </Link>
              <Link to="/studio/upload" onClick={() => setMobileMenuOpen(false)}>
                1. Upload & Validate Photograph
              </Link>
              <Link to="/studio/recommendations" onClick={() => setMobileMenuOpen(false)}>
                2. Top-3 Store Recommendations
              </Link>
              <Link to="/studio/try-on" onClick={() => setMobileMenuOpen(false)}>
                3. Digital Fitting Room
              </Link>
              <Link to="/admin/dashboard" onClick={() => setMobileMenuOpen(false)}>
                Store Owner / Staff Dashboard
              </Link>
            </div>
            <div className="border-t border-[#EAE1D7] pt-3">
              <StoreSwitcher />
            </div>
          </div>
        )}
      </header>

      <main className="layout-container flex-1 py-8">
        <PageTransition key={location.pathname}>{children}</PageTransition>
      </main>

      <footer className="border-t border-[#EAE1D7] bg-[#F5F0E9] py-8 text-xs text-[#756B61]">
        <div className="layout-container flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="font-editorial text-base font-semibold text-[#40382F]">
              Clothy AI — A Premium Digital Fashion Studio Powered by AI
            </p>
            <p>
              Recommendations are strictly matched against the selected retailer’s verified in-store
              catalog. Customer photographs are processed solely for session validation and try-on
              synthesis.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-5 font-medium text-[#40382F]">
            <Link to="/studio/upload" className="hover:text-[#A85238]">
              Start Studio Session
            </Link>
            <Link to="/admin/login" className="hover:text-[#A85238]">
              Retailer Login
            </Link>
          </div>
        </div>
      </footer>
      <ToastContainer />
    </div>
  );
};

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { adminUser, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { to: '/admin/dashboard', label: 'Overview Dashboard' },
    { to: '/admin/catalog', label: 'Ready-Made Catalog' },
    { to: '/admin/fabrics', label: 'Fabric & Cut-Piece Library' },
    { to: '/admin/designs', label: 'Garment Design Templates' },
    { to: '/admin/recommendations', label: 'Recommendation Logs' },
    { to: '/admin/try-ons', label: 'Try-On Job Monitor' },
    { to: '/admin/analytics', label: 'Store Event Analytics' },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFCF8] text-[#40382F]">
      <ModeAndHealthBar />

      {/* Mobile Admin Topbar */}
      <div className="flex items-center justify-between border-b border-[#EAE1D7] bg-[#FFFFFF] px-4 py-3 lg:hidden">
        <div>
          <Link to="/admin/dashboard" className="font-editorial text-xl font-bold text-[#40382F]">
            <Brand admin />
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-expanded={sidebarOpen}
            aria-label="Toggle admin navigation drawer"
          >
            {sidebarOpen ? '✕ Close Menu' : '☰ Store Menu'}
          </Button>
        </div>
      </div>

      <div className="flex flex-1 flex-col lg:flex-row">
        <aside
          className={`${
            sidebarOpen ? 'block' : 'hidden'
          } w-full shrink-0 border-b border-[#EAE1D7] bg-[#FFFFFF] p-6 lg:block lg:w-[264px] lg:border-r lg:border-b-0`}
        >
          <div className="hidden lg:block">
            <Link to="/admin/dashboard" className="font-editorial text-2xl font-bold text-[#40382F]">
              <Brand admin />
            </Link>
            <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-widest text-[#A85238]">
              Retail Operations Suite
            </p>
          </div>

          <div className="mt-4 lg:mt-6">
            <p className="typo-label mb-1.5">Tenant Store Context</p>
            <StoreSwitcher isAdminScope />
            <p className="mt-1.5 text-[11px] leading-snug text-[#756B61]">
              Backend authorization enforces tenant isolation; x-store-id selects the active store.
            </p>
          </div>

          <nav aria-label="Store Management Navigation" className="mt-6 flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `rounded-[5px] px-3.5 py-2.5 text-xs font-semibold transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#A85238] text-[#FFFFFF]'
                      : 'text-[#756B61] hover:bg-[#F5F0E9] hover:text-[#40382F]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-6 border-t border-[#EAE1D7] pt-5 text-xs">
            {adminUser ? (
              <div className="space-y-2">
                <p className="font-semibold text-[#40382F]">{adminUser.fullName}</p>
                <p className="font-mono-code text-[11px] text-[#756B61] truncate">{adminUser.email}</p>
                <StatusBadge status="active" label={adminUser.role} />
                <div className="pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      logout();
                      navigate('/admin/login');
                    }}
                  >
                    Sign Out
                  </Button>
                </div>
              </div>
            ) : (
              <Link to="/admin/login">
                <Button variant="outline" size="sm" className="w-full">
                  Sign In to Admin
                </Button>
              </Link>
            )}
            <div className="mt-4">
              <Link
                to="/"
                className="block text-center text-xs font-medium text-[#A85238] hover:underline"
              >
                ← Return to Customer Studio
              </Link>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-10">
          <div className="mx-auto max-w-6xl">
            <PageTransition key={location.pathname}>{children}</PageTransition>
          </div>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
};
