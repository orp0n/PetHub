import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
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
    return 'Cannot reach the Express backend. Make sure PetHub Backend is running on port 5000.';
  }
  return fallback;
}

export default api;
