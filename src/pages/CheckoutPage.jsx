import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { DB } from '../utils/db';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user, refresh, toast } = usePetHub();

  const [cart, setCart] = useState([]);
  const [discountRate, setDiscountRate] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState('');
  const [addr, setAddr] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [method, setMethod] = useState('standard');
  const [pay, setPay] = useState('cod');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/cart'),
      api.get('/auth/profile', { params: { email: user.email } }).catch(() => ({ data: {} })),
    ])
      .then(([cartRes, profRes]) => {
        if (!active) return;
        const items = cartRes.data.items || [];
        if (!items.length) {
          navigate('/cart', { replace: true });
          return;
        }
        setCart(items);
        setDiscountRate(cartRes.data.discount || 0);
        const prof = profRes.data?.user;
        if (prof) {
          setPhone(prof.phone || '');
          setAddr(prof.address || '');
        }
        setLoaded(true);
      })
      .catch((err) => {
        toast(getApiError(err, 'Failed to load checkout.'));
      });
    return () => {
      active = false;
    };
  }, [user.email, navigate, toast]);

  const sub = cart.reduce((n, i) => n + i.price * i.qty, 0);
  const disc = Math.round(sub * discountRate);
  const shipCost = method === 'express' ? 160 : 80;
  const freeShip = sub >= 2000 && method === 'standard';
  const ship = freeShip ? 0 : shipCost;
  const total = Math.max(0, sub - disc + ship);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanAddr = addr.trim();

    if (cleanName.length < 2) {
      toast('Enter the recipient name.');
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      toast('Enter a valid mobile number (01XXXXXXXXX).');
      return;
    }
    if (cleanAddr.length < 8) {
      toast('Add the full delivery address.');
      return;
    }

    try {
      const res = await api.post('/orders', {
        name: cleanName,
        phone: cleanPhone,
        addr: cleanAddr,
        city,
        method,
        payment: pay,
      });
      await refresh();
      navigate(`/orders?placed=${res.data.order.id}`);
    } catch (err) {
      toast(getApiError(err, 'Failed to place order.'));
    }
  };

  return (
    <InnerLayout activeNav="shop" pageClass="checkout-page" title="Checkout | PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>Checkout</h1>
            <p>Two minutes and your pet's order is on its way.</p>
          </div>
          <Link className="btn btn-ghost" to="/cart">
            Back to cart
          </Link>
        </div>

        {loaded && (
          <div className="cwrap">
            <div>
              <section className="blk glass">
                <h2>Delivery address</h2>
                <div className="row2">
                  <div>
                    <label className="fld" htmlFor="name">
                      Recipient name
                    </label>
                    <input
                      className="inp"
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="fld" htmlFor="phone">
                      Mobile number
                    </label>
                    <input
                      className="inp"
                      id="phone"
                      placeholder="01XXXXXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
                <label className="fld" htmlFor="addr">
                  Full address
                </label>
                <input
                  className="inp"
                  id="addr"
                  placeholder="House, road, area"
                  value={addr}
                  onChange={(e) => setAddr(e.target.value)}
                />
                <label className="fld" htmlFor="city">
                  City
                </label>
                <select
                  className="inp"
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                >
                  <option>Dhaka</option>
                  <option>Chattogram</option>
                  <option>Sylhet</option>
                  <option>Khulna</option>
                  <option>Rajshahi</option>
                </select>
              </section>

              <section className="blk glass">
                <h2>Delivery speed</h2>
                <div className="opts">
                  <label className={`opt${method === 'standard' ? ' on' : ''}`}>
                    <input
                      type="radio"
                      name="ship"
                      value="standard"
                      checked={method === 'standard'}
                      onChange={() => setMethod('standard')}
                    />
                    <span className="grow">
                      <b>Standard - 2 to 4 days</b>
                      <span>BDT 80 · free over BDT 2,000</span>
                    </span>
                  </label>
                  <label className={`opt${method === 'express' ? ' on' : ''}`}>
                    <input
                      type="radio"
                      name="ship"
                      value="express"
                      checked={method === 'express'}
                      onChange={() => setMethod('express')}
                    />
                    <span className="grow">
                      <b>Express - next day inside Dhaka</b>
                      <span>BDT 160</span>
                    </span>
                  </label>
                </div>
              </section>

              <section className="blk glass">
                <h2>Payment</h2>
                <div className="opts">
                  <label className={`opt${pay === 'cod' ? ' on' : ''}`}>
                    <input
                      type="radio"
                      name="pay"
                      value="cod"
                      checked={pay === 'cod'}
                      onChange={() => setPay('cod')}
                    />
                    <span className="grow">
                      <b>Cash on delivery</b>
                      <span>Pay the rider when the parcel arrives</span>
                    </span>
                  </label>

                  <label className={`opt${pay === 'bkash' ? ' on' : ''}`}>
                    <input
                      type="radio"
                      name="pay"
                      value="bkash"
                      checked={pay === 'bkash'}
                      onChange={() => setPay('bkash')}
                    />
                    <span className="grow">
                      <b>bKash</b>
                      <span>Send money to 01XXX-XXXXXX</span>
                    </span>
                  </label>
                  <div className={`payfields${pay === 'bkash' ? ' on' : ''}`}>
                    Demo build - no real payment is taken. The order is marked as paid when you
                    place it.
                  </div>

                  <label className={`opt${pay === 'nagad' ? ' on' : ''}`}>
                    <input
                      type="radio"
                      name="pay"
                      value="nagad"
                      checked={pay === 'nagad'}
                      onChange={() => setPay('nagad')}
                    />
                    <span className="grow">
                      <b>Nagad</b>
                      <span>Send money to 01XXX-XXXXXX</span>
                    </span>
                  </label>
                  <div className={`payfields${pay === 'nagad' ? ' on' : ''}`}>
                    Demo build - no real payment is taken.
                  </div>

                  <label className={`opt${pay === 'card' ? ' on' : ''}`}>
                    <input
                      type="radio"
                      name="pay"
                      value="card"
                      checked={pay === 'card'}
                      onChange={() => setPay('card')}
                    />
                    <span className="grow">
                      <b>Card</b>
                      <span>Visa, Mastercard, Amex</span>
                    </span>
                  </label>
                  <div className={`payfields${pay === 'card' ? ' on' : ''}`}>
                    Demo build - card details are never collected or stored.
                  </div>
                </div>
              </section>
            </div>

            <aside className="sum glass">
              <h2 className="sectitle">Order summary</h2>
              <div id="items">
                {cart.map((l) => (
                  <div className="miniline" key={l.id}>
                    <span
                      className="sw"
                      style={{ background: `linear-gradient(150deg,${l.g[0]},${l.g[1]})` }}
                    ></span>
                    <span className="grow">
                      {l.name}
                      <span className="muted"> × {l.qty}</span>
                    </span>
                    <b>{DB.money(l.price * l.qty)}</b>
                  </div>
                ))}
              </div>
              <div className="sumrow" style={{ marginTop: 10 }}>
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
                <b id="tot">{DB.money(total)}</b>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-block"
                id="place"
                style={{ marginTop: 16 }}
                onClick={handlePlaceOrder}
              >
                Place order
              </button>
              <p className="tiny muted" style={{ marginTop: 10 }}>
                By placing the order you agree to our delivery and return policy.
              </p>
            </aside>
          </div>
        )}
      </div>
    </InnerLayout>
  );
}
