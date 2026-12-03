import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { DB } from '../utils/db';

export default function ProductPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToCart, toast } = usePetHub();

  const id = searchParams.get('id') || '';
  const [p, setP] = useState({
    id: '',
    name: '',
    brand: '',
    cat: '',
    price: 0,
    old: 0,
    rating: 0,
    reviews: 0,
    stock: 0,
    desc: '',
    g: ['#FFE2D2', '#F7B79C'],
  });
  const [rel, setRel] = useState([]);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    api
      .get(`/products/${encodeURIComponent(id)}`)
      .then((res) => {
        if (!active) return;
        setP(res.data.product);
        setRel(res.data.related || []);
      })
      .catch((err) => {
        toast(getApiError(err, 'Failed to load product.'));
      });
    return () => {
      active = false;
    };
  }, [id, toast]);

  if (!p.id) {
    return (
      <InnerLayout activeNav="shop" pageClass="product-page" title="Product not found | PetHub">
        <div className="wrap card glass empty">
          <h3>Product not found</h3>
          <Link className="btn btn-ghost btn-sm" to="/shop">
            Browse the store
          </Link>
        </div>
      </InnerLayout>
    );
  }

  const stars =
    '★★★★★'.slice(0, Math.round(p.rating)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(p.rating));

  return (
    <InnerLayout activeNav="shop" pageClass="product-page" title={`${p.name} | PetHub`}>
      <div className="wrap">
        <div className="pagehead">
          <div>
            <Link to="/shop" className="tiny" style={{ color: 'var(--rose-deep)', fontWeight: 650 }}>
              ← Back to store
            </Link>
          </div>
        </div>

        <div className="pwrap">
          <div
            className="gallery glass"
            id="gal"
            style={{ background: `linear-gradient(150deg,${p.g[0]},${p.g[1]})` }}
          >
            {p.old ? (
              <span className="sale" id="off">
                -{Math.round((1 - p.price / p.old) * 100)}%
              </span>
            ) : null}
          </div>

          <div className="info glass">
            <span className="brandline" id="brand">
              {p.brand}
            </span>
            <h1 id="name" style={{ marginTop: 8 }}>
              {p.name}
            </h1>
            <div className="stars" id="rating">
              {stars}{' '}
              <span className="muted">
                {p.rating} · {p.reviews} reviews
              </span>
            </div>
            <div className="pricebox">
              <b id="price">{DB.money(p.price)}</b>
              {p.old ? <s id="old">{DB.money(p.old)}</s> : null}
            </div>
            <p style={{ fontSize: 14.5, lineHeight: 1.65, color: 'var(--ink-soft)' }} id="desc">
              {p.desc}
            </p>

            <div className="qty" style={{ marginTop: 18 }}>
              <button
                type="button"
                id="minus"
                onClick={() => setQty((v) => Math.max(1, Number(v) - 1))}
              >
                −
              </button>
              <input
                id="qty"
                value={qty}
                inputMode="numeric"
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) setQty(Math.max(1, Math.min(10, val)));
                }}
              />
              <button
                type="button"
                id="plus"
                onClick={() => setQty((v) => Math.min(10, Number(v) + 1))}
              >
                +
              </button>
            </div>

            <div className="buyrow">
              <button
                type="button"
                className="btn btn-ghost"
                id="add"
                onClick={async () => {
                  const ok = await addToCart(p.id, Number(qty));
                  if (ok) toast(`Added ${qty} × ${p.name}`);
                }}
              >
                Add to cart
              </button>
              <button
                type="button"
                className="btn btn-primary"
                id="buy"
                onClick={async () => {
                  const ok = await addToCart(p.id, Number(qty));
                  if (ok) navigate('/checkout');
                }}
              >
                Buy now
              </button>
            </div>

            <div className="meta">
              <div>
                <span>Availability</span>
                <b id="stock">{p.stock > 0 ? `In stock · ${p.stock} left` : 'Out of stock'}</b>
              </div>
              <div>
                <span>Category</span>
                <b id="cat">{p.cat}</b>
              </div>
              <div>
                <span>SKU</span>
                <b id="sku">PH-{p.id.toUpperCase()}</b>
              </div>
              <div>
                <span>Delivery</span>
                <b>1–3 days inside Dhaka</b>
              </div>
            </div>
          </div>
        </div>

        <section style={{ paddingTop: 20 }}>
          <h2 className="sectitle">
            You may also like <Link to="/shop">See all →</Link>
          </h2>
          <div className="shopgrid" id="related">
            {rel.map((r) => (
              <Link
                key={r.id}
                className="prod glass"
                to={`/product?id=${r.id}`}
                style={{ textDecoration: 'none' }}
              >
                <div
                  className="prodmedia"
                  style={{ background: `linear-gradient(150deg,${r.g[0]},${r.g[1]})` }}
                ></div>
                <div className="prodbody">
                  <span className="brandline">{r.brand}</span>
                  <h3>{r.name}</h3>
                  <div className="price">
                    <b>{DB.money(r.price)}</b>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </InnerLayout>
  );
}
