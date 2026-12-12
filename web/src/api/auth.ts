import { apiRequest } from './api';
import { AdminUser } from '../types/domain';
import { AdminAuthResponseSchema } from '../schemas/apiSchemas';
import { useAppConfigStore } from '../store/useAppConfigStore';

export async function loginStoreAdmin(credentials: {
  email: string;
  password: string;
}): Promise<AdminUser> {
  const { mode } = useAppConfigStore.getState();

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 350));
    return {
      id: 'admin-demo-01',
      email: credentials.email,
      fullName: 'Rushikesh (Demo Store Owner)',
      role: 'store_owner',
      authorizedStoreIds: [
        'store-royal-menswear-solapur',
        'store-atelier-bespoke-pune',
      ],
      token: 'demo-jwt-token-non-production',
    };
  }

  const res = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: credentials,
    schema: AdminAuthResponseSchema,
  });

  return {
    ...res.user,
    token: res.token,
  };
}

export async function registerStoreAdmin(payload: {
  fullName: string;
  email: string;
  password: string;
  storeName: string;
  city: string;
}): Promise<AdminUser> {
  const { mode } = useAppConfigStore.getState();

  if (mode === 'demo') {
    await new Promise((r) => setTimeout(r, 400));
    return {
      id: 'admin-demo-registered',
      email: payload.email,
      fullName: payload.fullName,
      role: 'store_owner',
      authorizedStoreIds: ['store-royal-menswear-solapur'],
      token: 'demo-jwt-token-registered',
    };
  }

  const res = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: payload,
    schema: AdminAuthResponseSchema,
  });

  return {
    ...res.user,
    token: res.token,
  };
}
