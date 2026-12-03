import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { DB } from '../utils/db';

const SHIP = 80;
const FREE_OVER = 2000;

export default function CartPage() {
  const navigate = useNavigate();
  const { refresh, toast } = usePetHub();

  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [code, setCode] = useState('');

  const loadCart = useCallback(async () => {
    try {
      const res = await api.get('/cart');
      setCart(res.data.items || []);
      setDiscount(res.data.discount || 0);
    } catch (err) {
      toast(getApiError(err, 'Failed to load cart.'));
    }
  }, [toast]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const changeQty = async (id, delta) => {
    try {
      const res = await api.patch('/cart/item', { productId: id, delta });
      setCart(res.data.items || []);
      await refresh();
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const removeItem = async (id) => {
    try {
      const res = await api.delete(`/cart/item/${encodeURIComponent(id)}`);
      setCart(res.data.items || []);
      await refresh();
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const applyCoupon = async () => {
    try {
      const res = await api.post('/cart/coupon', { code });
      setDiscount(res.data.discount || 0);
      if (res.data.message) toast(res.data.message);
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const sub = cart.reduce((n, i) => n + i.price * i.qty, 0);
  const ship = cart.length ? (sub >= FREE_OVER ? 0 : SHIP) : 0;
  const disc = Math.round(sub * discount);
  const tot = Math.max(0, sub - disc + ship);

  return (
    <InnerLayout activeNav="shop" pageClass="cart-page" title="Your cart | PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>Your cart</h1>
            <p>Review your items, then choose a delivery address.</p>
          </div>
          <Link className="btn btn-ghost" to="/shop">
            Continue shopping
          </Link>
        </div>

        {!cart.length ? (
          <div id="empty" className="card glass empty">
            <h3>Your cart is empty</h3>
            <p>Food, toys and grooming essentials for your pet are one click away.</p>
            <Link className="btn btn-primary btn-sm" to="/shop">
              Browse the store
            </Link>
          </div>
        ) : (
          <div className="cwrap" id="withitems">
            <section className="card glass">
              <h2 className="sectitle">Items</h2>
              <div id="lines">
                {cart.map((l) => (
                  <div className="line" key={l.id}>
                    <div
                      className="thumb"
                      style={{ background: `linear-gradient(150deg,${l.g[0]},${l.g[1]})` }}
                    ></div>
                    <div className="grow">
                      <h4>{l.name}</h4>
                      <p className="tiny muted">
                        {l.brand} · {DB.money(l.price)} each
                      </p>
                    </div>
                    <div className="qtybox">
                      <button type="button" onClick={() => changeQty(l.id, -1)}>
                        −
                      </button>
                      <span>{l.qty}</span>
                      <button type="button" onClick={() => changeQty(l.id, 1)}>
                        +
                      </button>
                    </div>
                    <b style={{ minWidth: 96, textAlign: 'right', fontSize: 14 }}>
                      {DB.money(l.price * l.qty)}
                    </b>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '6px 10px' }}
                      onClick={() => removeItem(l.id)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <aside className="sum glass">
              <h2 className="sectitle">Order summary</h2>
              <div className="sumrow">
                <span>Subtotal</span>
                <b id="sub">{DB.money(sub)}</b>
              </div>
              <div className="sumrow">
                <span>Delivery</span>
                <b id="ship">{ship ? DB.money(ship) : 'Free'}</b>
              </div>
              <div className="sumrow">
                <span>Discount</span>
                <b id="disc">{disc ? '-' + DB.money(disc) : DB.money(0)}</b>
              </div>
              <div className="sumrow total">
                <span>Total</span>
                <b id="tot">{DB.money(tot)}</b>
              </div>

              <div className="coupon">
                <input
                  id="code"
                  placeholder="Coupon code (PETHUB10)"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
                <button type="button" className="btn btn-ghost btn-sm" id="apply" onClick={applyCoupon}>
                  Apply
                </button>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-block"
                id="go"
                onClick={() => navigate('/checkout')}
              >
                Proceed to checkout
              </button>
              <p className="tiny muted" style={{ marginTop: 12 }}>
                Free delivery over BDT 2,000. Inside Dhaka in 1–2 days.
              </p>
            </aside>
          </div>
        )}
      </div>
    </InnerLayout>
  );
}
