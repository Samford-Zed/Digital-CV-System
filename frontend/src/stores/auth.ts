import { create } from 'zustand'; import { api, setAccessToken } from '../lib/api';
export interface User { id: string; firstName: string; lastName: string; email: string; roles: string[]; emailVerifiedAt: string | null; accountStatus: string }
interface AuthState { user: User | null; ready: boolean; initialize: () => Promise<void>; login: (email: string, password: string) => Promise<User>; logout: () => Promise<void>; }
export const useAuth = create<AuthState>((set) => ({ user: null, ready: false,
  initialize: async () => { try { const { data } = await api.post('/auth/refresh'); const accessToken = data?.data?.accessToken ?? null; setAccessToken(accessToken); set({ user: data?.data?.user ?? null, ready: true }); } catch { setAccessToken(null); set({ user: null, ready: true }); } },
  login: async (email, password) => { const { data } = await api.post('/auth/login', { email, password }); setAccessToken(data.data.accessToken); set({ user: data.data.user }); return data.data.user as User; },
  logout: async () => { try { await api.post('/auth/logout'); } finally { setAccessToken(null); set({ user: null }); } },
}));
