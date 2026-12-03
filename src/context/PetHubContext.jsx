import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api, { getApiError } from '../api/client';
import { DB } from '../utils/db';

const PetHubContext = createContext(null);

export function PetHubProvider({ children }) {
  const [user, setUser] = useState(() => {
    DB.clearLegacyData();
    return DB.user();
  });
  const [cartCount, setCartCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toastState, setToastState] = useState({ message: '', visible: false });
  const timerRef = useRef(null);

  const toast = useCallback((msg) => {
    setToastState({ message: msg, visible: true });
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setToastState((prev) => ({ ...prev, visible: false }));
    }, 3400);
  }, []);

  const refresh = useCallback(async () => {
    const currentUser = DB.user();
    setUser(currentUser);
    try {
      const [cartRes, noteRes] = await Promise.all([
        api.get('/cart', { params: { email: currentUser?.email || 'guest' } }),
        currentUser ? api.get('/notifications') : Promise.resolve({ data: { unreadCount: 0 } }),
      ]);
      setCartCount(cartRes.data.count || 0);
      setUnreadCount(noteRes.data.unreadCount || 0);
    } catch {
      // Keep UI responsive even if backend is offline
    }
  }, []);

  useEffect(() => {
    refresh();
    const onStorage = () => refresh();
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [refresh]);

  const addToCart = useCallback(
    async (id, qty = 1) => {
      try {
        const res = await api.post('/cart/add', { productId: id, qty });
        setCartCount(res.data.count || 0);
        return true;
      } catch (err) {
        toast(getApiError(err, 'Failed to add item to cart.'));
        return false;
      }
    },
    [toast]
  );

  const logout = useCallback(() => {
    localStorage.removeItem('pethub_user');
    setUser(null);
    setUnreadCount(0);
    refresh();
  }, [refresh]);

  const wipeAll = useCallback(async () => {
    try {
      await api.post('/auth/reset');
    } catch {
      // ignore if offline
    }
    [
      'pethub_user',
      'pethub_users',
      'pethub_requests',
      'pethub_mypets',
      'pethub_favs',
      'pethub_listings',
      'pethub_notifications',
      'pethub_cart',
      'pethub_orders',
      'pethub_coupon',
    ].forEach((k) => localStorage.removeItem(k));
    setUser(null);
    setCartCount(0);
    setUnreadCount(0);
  }, []);

  return (
    <PetHubContext.Provider
      value={{
        user,
        cartCount,
        unreadCount,
        toastState,
        toast,
        refresh,
        addToCart,
        logout,
        wipeAll,
      }}
    >
      {children}
    </PetHubContext.Provider>
  );
}

export function usePetHub() {
  const ctx = useContext(PetHubContext);
  if (!ctx) throw new Error('usePetHub must be used within PetHubProvider');
  return ctx;
}
