import axios from 'axios';
import { cacheOfflineData, getCachedOfflineData } from '../utils/indexedDB';

const api = axios.create({
  baseURL: (import.meta as any).env?.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('agrisense_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    // If it's a GET request, automatically cache data for offline use
    if (response.config.method === 'get' && response.data?.success) {
      const cacheKey = response.config.url + JSON.stringify(response.config.params || {});
      cacheOfflineData(cacheKey, response.data).catch(() => {});
    }
    return response;
  },
  async (error) => {
    // If offline or network error on a GET request, try to return from offline cache
    if (!navigator.onLine || error.code === 'ERR_NETWORK' || !error.response) {
      if (error.config?.method === 'get') {
        const cacheKey = error.config.url + JSON.stringify(error.config.params || {});
        const cachedData = await getCachedOfflineData(cacheKey);
        if (cachedData) {
          console.warn('Network offline: Served data from IndexedDB cache for', error.config.url);
          return { data: { ...cachedData, _isOfflineCached: true } };
        }
      }
    }
    // If 401 Unauthorized, token is expired or invalidated by DB reset
    if (error.response?.status === 401) {
      localStorage.removeItem('agrisense_token');
      localStorage.removeItem('agrisense_cached_user');
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login?expired=true';
      }
    }

    return Promise.reject(error);
  }
);

export default api;
