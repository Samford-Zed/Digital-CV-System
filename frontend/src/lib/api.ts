import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1';
let accessToken: string | null = null; let refreshPromise: Promise<string | null> | null = null;
export const setAccessToken = (token: string | null) => { accessToken = token; };
export const api = axios.create({ baseURL, withCredentials: true, headers: { 'Content-Type': 'application/json' } });
api.interceptors.request.use((config) => { if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`; return config; });
api.interceptors.response.use((response) => response, async (error: AxiosError) => {
  const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
  if (error.response?.status !== 401 || !original || original._retry || original.url?.includes('/auth/refresh') || original.url?.includes('/auth/login')) throw error;
  original._retry = true; refreshPromise ??= api.post('/auth/refresh').then(({ data }) => { const token = data.data.accessToken as string; accessToken = token; return token; }).catch(() => { accessToken = null; return null; }).finally(() => { refreshPromise = null; });
  const next = await refreshPromise; if (!next) throw error; original.headers.Authorization = `Bearer ${next}`; return api(original);
});
