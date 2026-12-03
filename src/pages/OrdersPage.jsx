import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { DB } from '../utils/db';

const STEPS = ['placed', 'confirmed', 'shipped', 'delivered'];

function statusOf(o, now) {
  const mins = (now - o.at) / 60000;
  if (o.status === 'cancelled') return { key: 'cancelled', label: 'Cancelled' };
  if (mins > 3) return { key: 'delivered', label: 'Delivered' };
  if (mins > 2) return { key: 'shipped', label: 'On the way' };
  if (mins > 1) return { key: 'confirmed', label: 'Confirmed' };
  return { key: 'placed', label: 'Placed' };
}

export default function OrdersPage() {
  const [searchParams] = useSearchParams();
  const { user, refresh, toast } = usePetHub();

  const [orders, setOrders] = useState([]);
  const [now, setNow] = useState(() => Date.now());

  const loadOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders', { params: { email: user.email } });
      setOrders(res.data.orders || []);
    } catch (err) {
      toast(getApiError(err, 'Failed to load orders.'));
    }
  }, [user.email, toast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const placed = searchParams.get('placed');
    if (placed) {
      const t = setTimeout(() => toast(`Order ${placed} placed. Thank you!`), 300);
      return () => clearTimeout(t);
    }
  }, [searchParams, toast]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const cancelOrder = async (id) => {
    try {
      await api.patch(`/orders/${encodeURIComponent(id)}/cancel`);
      await refresh();
      toast('Order cancelled');
      loadOrders();
    } catch (err) {
      toast(getApiError(err));
    }
  };

  return (
    <InnerLayout activeNav="shop" pageClass="orders-page" title="Orders | PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>Your orders</h1>
            <p>Track deliveries and see what you bought before.</p>
          </div>
          <Link className="btn btn-primary" to="/shop">
            Shop again
          </Link>
        </div>

        <div id="list">
          {orders.length ? (
            orders.map((o) => {
              const st = statusOf(o, now);
              const idx = STEPS.indexOf(st.key);
              const cancelled = st.key === 'cancelled';
              return (
                <article className="order glass" key={o.id}>
                  <div className="ohead">
                    <div>
                      <h3>Order {o.id}</h3>
                      <div className="tiny">
                        {new Date(o.at).toLocaleString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {o.address.city}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span
                        className={`chip ${cancelled ? 'rose' : st.key === 'delivered' ? '' : 'warn'}`}
                      >
                        {st.label}
                      </span>
                      <b style={{ fontSize: 15 }}>{DB.money(o.total)}</b>
                    </div>
                  </div>
                  <div className="oitems">
                    {o.items.map((i, k) => (
                      <span className="oitem" key={k}>
                        <span
                          className="sw"
                          style={{ background: `linear-gradient(150deg,${i.g[0]},${i.g[1]})` }}
                        ></span>
                        {i.name} × {i.qty}
                      </span>
                    ))}
                  </div>
                  {!cancelled && (
                    <div className="steps">
                      {STEPS.map((s, i) => (
                        <div
                          key={s}
                          className={`step ${i < idx ? 'done' : i === idx ? 'now' : ''}`}
                        >
                          {s[0].toUpperCase() + s.slice(1)}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="ofoot">
                    <span className="tiny muted">
                      {o.payment.toUpperCase()} ·{' '}
                      {o.method === 'express' ? 'Express delivery' : 'Standard delivery'} ·{' '}
                      {o.address.name}, {o.address.phone}
                    </span>
                    {st.key === 'placed' && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => cancelOrder(o.id)}
                      >
                        Cancel order
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          ) : (
            <div className="card glass empty">
              <h3>No orders yet</h3>
              <p>Your pet supplies will show up here after your first order.</p>
              <Link className="btn btn-primary btn-sm" to="/shop">
                Visit the store
              </Link>
            </div>
          )}
        </div>
      </div>
    </InnerLayout>
  );
}
