import { writable } from 'svelte/store';
import { browser } from '$app/environment';

export interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  isSuperAdmin: boolean;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  authenticated: boolean;
  loading: boolean;
}

const mockUser: User = {
  id: '1',
  username: 'admin',
  email: 'admin@anyint.ai',
  fullName: 'Admin',
  isSuperAdmin: true
};

function createAuthStore() {
  const { subscribe, set, update } = writable<AuthState>({
    user: null, token: null, authenticated: false, loading: false
  });

  return {
    subscribe,
    login: async (username: string, password: string) => {
      update(s => ({ ...s, loading: true }));
      await new Promise(r => setTimeout(r, 500));
      if (username === 'admin' && password === 'admin') {
        const token = 'mock-token-' + Date.now();
        if (browser) localStorage.setItem('admin_token', token);
        set({ user: mockUser, token, authenticated: true, loading: false });
        return { success: true };
      }
      update(s => ({ ...s, loading: false }));
      return { success: false, message: 'Invalid credentials. Use admin/admin' };
    },
    logout: async () => {
      if (browser) localStorage.removeItem('admin_token');
      set({ user: null, token: null, authenticated: false, loading: false });
    },
    checkAuth: async () => {
      if (!browser) return false;
      const token = localStorage.getItem('admin_token');
      if (token) {
        set({ user: mockUser, token, authenticated: true, loading: false });
        return true;
      }
      set({ user: null, token: null, authenticated: false, loading: false });
      return false;
    },
    changePassword: async (_current: string, _newPw: string) => {
      await new Promise(r => setTimeout(r, 500));
      return { success: true, message: 'Password changed successfully' };
    }
  };
}

export const auth = createAuthStore();
