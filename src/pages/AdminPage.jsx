import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { DB } from '../utils/db';

export default function AdminPage() {
  const { user, refresh, toast } = usePetHub();

  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [pending, setPending] = useState(0);

  const loadAdmin = useCallback(async () => {
    if (user.role !== 'Admin') return;
    try {
      const res = await api.get('/admin/overview', { params: { email: user.email } });
      setUsers(res.data.users || []);
      setListings(res.data.listings || []);
      setOrders(res.data.orders || []);
      setPending(res.data.pendingCount || 0);
    } catch (err) {
      toast(getApiError(err, 'Failed to load admin overview.'));
    }
  }, [user.email, user.role, toast]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  if (user.role !== 'Admin') {
    return (
      <InnerLayout activeNav="dash" pageClass="admin-page" title="Admin dashboard | PetHub">
        <div className="wrap">
          <div className="card glass empty" style={{ marginTop: 36 }}>
            <h3>Admins only</h3>
            <p>
              This panel opens only for the admin account. Your account is signed in as a customer.
            </p>
            <Link className="btn btn-primary btn-sm" to="/dashboard">
              Back to my dashboard
            </Link>
          </div>
        </div>
      </InnerLayout>
    );
  }

  const revenue = orders.filter((o) => o.status !== 'cancelled').reduce((n, o) => n + o.total, 0);

  const days = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const dayTotals = days.map((dd) => {
    const k = dd.toISOString().slice(0, 10);
    return orders
      .filter((o) => new Date(o.at).toISOString().slice(0, 10) === k)
      .reduce((n, o) => n + o.total, 0);
  });
  const maxVal = Math.max(1, ...dayTotals);

  const cancelOrder = async (id) => {
    try {
      await api.patch(`/orders/${encodeURIComponent(id)}/cancel`);
      await refresh();
      toast('Order cancelled');
      loadAdmin();
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const removeListing = async (id) => {
    try {
      await api.delete(`/listings/${encodeURIComponent(id)}`);
      setListings((prev) => prev.filter((x) => x.id !== id));
      toast('Listing removed');
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const displayUsers = (
    users.length ? users : [{ name: 'Demo User', email: 'demo@pethub.com', role: 'Customer' }]
  ).slice(0, 6);

  return (
    <InnerLayout activeNav="dash" pageClass="admin-page" title="Admin dashboard | PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>Admin dashboard</h1>
            <p>Users, listings, orders and the numbers behind them. Admin account only.</p>
          </div>
          <Link className="btn btn-ghost" to="/dashboard">
            My dashboard
          </Link>
        </div>

        <div className="stats">
          <div className="stat glass">
            <b id="sU">{users.length || 1}</b>
            <span>Accounts</span>
          </div>
          <div className="stat glass">
            <b id="sL">{listings.length}</b>
            <span>Live listings</span>
          </div>
          <div className="stat glass">
            <b id="sO">{orders.length}</b>
            <span>Orders</span>
          </div>
          <div className="stat glass">
            <b id="sR">{DB.money(revenue)}</b>
            <span>Order value</span>
          </div>
        </div>

        <div className="cols">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <section className="card glass">
              <h2 className="sectitle">Orders this week</h2>
              <div className="chart" id="chart">
                {days.map((d, i) => {
                  const val = dayTotals[i];
                  return (
                    <div className="col" key={i}>
                      <div
                        className="bar"
                        style={{ height: `${Math.max(4, (val / maxVal) * 100)}%` }}
                        title={DB.money(val)}
                      ></div>
                      <span className="lbl">
                        {d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card glass">
              <h2 className="sectitle">
                Recent orders <Link to="/orders">All orders →</Link>
              </h2>
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="orders">
                  {orders.length ? (
                    orders.slice(0, 6).map((o) => (
                      <tr key={o.id}>
                        <td>
                          <b>{o.id}</b>
                          <div className="mini">{new Date(o.at).toLocaleDateString('en-GB')}</div>
                        </td>
                        <td>
                          {o.address.name}
                          <div className="mini">{o.address.city}</div>
                        </td>
                        <td>{o.items.reduce((n, i) => n + i.qty, 0)} items</td>
                        <td>
                          <b>{DB.money(o.total)}</b>
                        </td>
                        <td>
                          <span className={`chip ${o.status === 'cancelled' ? 'rose' : 'warn'}`}>
                            {o.status}
                          </span>
                        </td>
                        <td className="acts">
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => cancelOrder(o.id)}
                          >
                            Cancel
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="mini" style={{ padding: '18px 6px' }}>
                        No orders yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>

            <section className="card glass">
              <h2 className="sectitle">Adoption listings</h2>
              <table>
                <thead>
                  <tr>
                    <th>Pet</th>
                    <th>Posted by</th>
                    <th>AI score</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="listings">
                  {listings.length ? (
                    listings.slice(0, 6).map((l) => (
                      <tr key={l.id}>
                        <td>
                          <b>{l.name}</b>
                          <div className="mini">
                            {l.breed} · {l.species}
                          </div>
                        </td>
                        <td>
                          {l.shelter}
                          <div className="mini">{l.place}</div>
                        </td>
                        <td>
                          <b>{DB.assess(l).score.toFixed(1)}</b>
                          <div className="mini">AI score</div>
                        </td>
                        <td className="acts">
                          <Link className="btn btn-ghost" to={`/pet-details?id=${l.id}`}>
                            View
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => removeListing(l.id)}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="mini" style={{ padding: '18px 6px' }}>
                        No listings yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <section className="card glass">
              <h2 className="sectitle">Pending requests</h2>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                <b style={{ fontFamily: "'Sora'", fontSize: 32 }} id="pending">
                  {pending}
                </b>
                <span className="tiny muted">adoption requests waiting for a shelter reply</span>
              </div>
            </section>

            <section className="card glass">
              <h2 className="sectitle">Accounts</h2>
              <table>
                <tbody id="users">
                  {displayUsers.map((u, idx) => (
                    <tr key={u.email + idx}>
                      <td>
                        <b>{u.name}</b>
                        <div className="mini">{u.email}</div>
                      </td>
                      <td>
                        <span className="chip">{u.role || 'Customer'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="card glass">
              <h2 className="sectitle">Quick links</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link className="btn btn-ghost btn-sm" to="/adopt">
                  Manage listings
                </Link>
                <Link className="btn btn-ghost btn-sm" to="/shop">
                  Store products
                </Link>
                <Link className="btn btn-ghost btn-sm" to="/vets">
                  Vet directory
                </Link>
                <Link className="btn btn-ghost btn-sm" to="/notifications">
                  Notifications
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </InnerLayout>
  );
}
