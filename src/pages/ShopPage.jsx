import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { PawSvg, SearchIcon } from '../components/Icons';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { DB } from '../utils/db';

const CATEGORIES = ['All', 'Food', 'Toys', 'Accessories', 'Grooming', 'Health'];

function renderStars(r) {
  return '★★★★★'.slice(0, Math.round(r)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r));
}

export default function ShopPage() {
  const [searchParams] = useSearchParams();
  const { addToCart, toast } = usePetHub();

  const [cat, setCat] = useState(searchParams.get('cat') || 'All');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('popular');
  const [list, setList] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/products', { params: { cat, q, sort } })
      .then((res) => {
        if (active) setList(res.data.products || []);
      })
      .catch((err) => {
        toast(getApiError(err, 'Failed to load products.'));
      });
    return () => {
      active = false;
    };
  }, [cat, q, sort, toast]);

  return (
    <InnerLayout activeNav="shop" pageClass="shop-page" title="Store | PetHub">
      <div className="wrap">
        <section className="shophero glass">
          <div>
            <h1>The PetHub store</h1>
            <p>
              Food, toys, grooming and health essentials. Delivered anywhere in Bangladesh. Free
              delivery over BDT 2,000.
            </p>
          </div>
          <span className="pill">Cash on delivery · bKash · Nagad</span>
        </section>

        <div className="shopbar">
          <div className="cats">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                className={cat === c ? 'on' : ''}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
          <label className="search">
            <SearchIcon />
            <input
              id="q"
              placeholder="Search products"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <select
            className="inp"
            id="sort"
            style={{ width: 'auto', padding: '10px 14px', fontSize: 13.5 }}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="popular">Most popular</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="rating">Highest rated</option>
          </select>
        </div>

        <div className="tiny muted" id="count" style={{ marginBottom: 10 }}>
          {list.length} products
        </div>
        <div className="shopgrid" id="grid">
          {list.length ? (
            list.map((p) => {
              const off = p.old ? Math.round((1 - p.price / p.old) * 100) : 0;
              return (
                <article className="prod glass" key={p.id}>
                  <div
                    className="prodmedia"
                    style={{ background: `linear-gradient(150deg,${p.g[0]},${p.g[1]})` }}
                  >
                    <PawSvg width={52} height={52} fill="rgba(255,255,255,.8)" />
                    {p.old ? <span className="sale">-{off}%</span> : null}
                  </div>
                  <div className="prodbody">
                    <span className="brandline">{p.brand}</span>
                    <h3>{p.name}</h3>
                    <div className="stars">
                      {renderStars(p.rating)} <span className="muted">({p.reviews})</span>
                    </div>
                    <div className="price">
                      <b>{DB.money(p.price)}</b>
                      {p.old ? <s>{DB.money(p.old)}</s> : null}
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={async () => {
                        const ok = await addToCart(p.id, 1);
                        if (ok) toast('Added to cart');
                      }}
                    >
                      Add to cart
                    </button>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="card glass empty" style={{ gridColumn: '1/-1' }}>
              <h3>Nothing found</h3>
              <p>Try another search or category.</p>
            </div>
          )}
        </div>
      </div>
    </InnerLayout>
  );
}
