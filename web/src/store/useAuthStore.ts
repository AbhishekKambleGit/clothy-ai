import { create } from 'zustand';
import { AdminUser } from '../types/domain';

interface AuthState {
  adminUser: AdminUser | null;
  isAuthenticated: boolean;
  setAdminUser: (user: AdminUser | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  adminUser: null,
  isAuthenticated: false,
  setAdminUser: (user) =>
    set({
      adminUser: user,
      isAuthenticated: Boolean(user && user.token),
    }),
  logout: () =>
    set({
      adminUser: null,
      isAuthenticated: false,
    }),
}));
