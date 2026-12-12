import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppConfigStore } from '../../store/useAppConfigStore';
import { loginStoreAdmin, registerStoreAdmin } from '../../api/auth';
import { Button, ErrorState, Input, StatusBadge } from '../../components/ui/Primitives';
import { ModeAndHealthBar } from '../../components/layout/AppLayouts';

export const AdminRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
};

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAdminUser } = useAuthStore();
  const { mode } = useAppConfigStore();

  const [email, setEmail] = useState('owner@royalheritage-solapur.in');
  const [password, setPassword] = useState('••••••••••••');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const fromPath =
    (location.state as { from?: string } | null)?.from || '/admin/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const user = await loginStoreAdmin({ email, password });
      setAdminUser(user);
      navigate(fromPath, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFCF8]">
      <ModeAndHealthBar />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded border border-[#EAE1D7] bg-[#FFFCF8] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#A85238]">
                Retailer Administration
              </span>
              <StatusBadge status={mode === 'demo' ? 'demo' : 'live'} />
            </div>
            <h1 className="font-editorial text-3xl font-semibold text-[#40382F]">
              Store Owner & Staff Sign In
            </h1>
            <p className="text-xs text-[#756B61]">
              Separate operational portal for managing store catalog, fabric swatches, garment
              templates, and virtual try-on jobs.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" data-testid="admin-login-form">
            <Input
              label="Store Admin Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <div className="rounded border border-[#EAE1D7] bg-[#F5F0E9] p-3 text-[11px] text-[#756B61]">
              <strong>Integration Contract:</strong> Calls{' '}
              <code className="font-mono-code">POST /api/auth/login</code>. In Demo Mode, signing in
              authenticates a demo store owner session scoped to Royal Heritage Menswear & Atelier
              Vastram.
            </div>

            {Boolean(error) && <ErrorState title="Admin Sign-In Failed" error={error} />}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={loading}
              className="w-full"
              data-testid="admin-login-submit-btn"
            >
              Sign In to Store Dashboard
            </Button>
          </form>

          <div className="flex items-center justify-between border-t border-[#EAE1D7] pt-4 text-xs">
            <Link to="/admin/register" className="font-semibold text-[#A85238] hover:underline">
              Register New Retail Store →
            </Link>
            <Link to="/" className="text-[#756B61] hover:text-[#40382F]">
              ← Customer Studio
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { setAdminUser } = useAuthStore();
  const { mode } = useAppConfigStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [storeName, setStoreName] = useState('');
  const [city, setCity] = useState('Solapur, Maharashtra');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const user = await registerStoreAdmin({
        fullName,
        email,
        password,
        storeName,
        city,
      });
      setAdminUser(user);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFCF8]">
      <ModeAndHealthBar />
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded border border-[#EAE1D7] bg-[#FFFCF8] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#A85238]">
                Tenant Onboarding
              </span>
              <StatusBadge status={mode === 'demo' ? 'demo' : 'live'} />
            </div>
            <h1 className="font-editorial text-3xl font-semibold text-[#40382F]">
              Register Retail Store Account
            </h1>
            <p className="text-xs text-[#756B61]">
              Connects to <code className="font-mono-code">POST /api/auth/register</code> to
              provision store-scoped catalog and virtual try-on management.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Owner / Manager Full Name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Rushikesh Deshmukh"
            />
            <Input
              label="Work Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@store.in"
            />
            <Input
              label="Retail Store Name"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="Royal Heritage Menswear"
            />
            <Input
              label="City / Branch"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <Input
              label="Password (min 8 chars)"
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {Boolean(error) && <ErrorState title="Store Registration Failed" error={error} />}

            <Button type="submit" variant="primary" size="lg" isLoading={loading} className="w-full">
              Create Store Admin Account
            </Button>
          </form>

          <div className="flex items-center justify-between border-t border-[#EAE1D7] pt-4 text-xs">
            <Link to="/admin/login" className="font-semibold text-[#A85238] hover:underline">
              ← Already registered? Sign In
            </Link>
            <Link to="/" className="text-[#756B61] hover:text-[#40382F]">
              Customer Studio
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
