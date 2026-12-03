import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  try {
    const raw = localStorage.getItem('pethub_user');
    const user = raw ? JSON.parse(raw) : null;
    if (user?.email) {
      config.headers['x-user-email'] = user.email;
    }
  } catch {
    // ignore storage errors
  }
  return config;
});

export function getApiError(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === 'ERR_NETWORK') {
    return `Cannot reach the Express backend. Start it with npm run dev:backend.`;
  }
  return fallback;
}

export default api;
