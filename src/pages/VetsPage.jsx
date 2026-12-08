import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { SearchIcon } from '../components/Icons';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { BANGLADESH_DIVISIONS } from '../data/bangladeshDivisions';

const DIVISIONS = [{ value: 'All', label: 'All divisions' }].concat(
  BANGLADESH_DIVISIONS.map((division) => ({ value: division, label: division }))
);

function renderStars(r) {
  return '★★★★★'.slice(0, Math.round(r)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(r));
}

export default function VetsPage() {
  const { toast } = usePetHub();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('All');
  const [openOnly, setOpenOnly] = useState(false);
  const [list, setList] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .get('/vets', { params: { city, q, openOnly } })
      .then((res) => {
        if (active) setList(res.data.vets || []);
      })
      .catch((err) => {
        toast(getApiError(err, 'Failed to load clinics.'));
      });
    return () => {
      active = false;
    };
  }, [city, q, openOnly, toast]);

  return (
    <InnerLayout activeNav="vets" pageClass="vets-page" title="Find a vet | PetHub">
      <div className="wrap">
        <section className="vhero glass">
          <h1>Find a veterinary clinic</h1>
          <p>
            Search clinics by name, area, service, or division. Clinic details are loaded from the
            PetHub database; call to confirm availability and fees.
          </p>
        </section>

        <div className="vbar">
          <label className="search" htmlFor="q">
            <SearchIcon />
            <input
              id="q"
              placeholder="Search clinic, area or service"
              aria-label="Search clinics by name, area, or service"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <div className="chipsrow">
            {DIVISIONS.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-pressed={city === c.value}
                className={city === c.value ? 'on' : ''}
                onClick={() => setCity(c.value)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`btn btn-ghost btn-sm${openOnly ? ' btn-primary' : ''}`}
            id="openOnly"
            onClick={() => setOpenOnly((o) => !o)}
          >
            Open now
          </button>
        </div>

        <div className="vwrap">
          <div>
            <div className="tiny muted" id="count" style={{ marginBottom: 10 }}>
              {list.length} clinics
            </div>
            <div className="vlist" id="list">
              {list.length ? (
                list.map((v) => (
                  <article className="vcard glass" key={v.id}>
                    <div className="vlogo">{v.name?.charAt(0) || 'V'}</div>
                    <div className="grow">
                      <h3>{v.name || 'Veterinary clinic'}</h3>
                      <div className="vmeta">
                        <span>{[v.area, v.city].filter(Boolean).join(', ')}</span>
                        {(v.rating > 0 || v.reviews > 0) && (
                          <>
                            <span>·</span>
                            <span style={{ color: '#A9705E' }}>
                              {renderStars(v.rating)} {v.rating} ({v.reviews} reviews)
                            </span>
                          </>
                        )}
                      </div>
                      <div className="vspec">
                        {v.services.slice(0, 4).map((s) => (
                          <span key={s}>{s}</span>
                        ))}
                      </div>
                    </div>
                    <div className="vright">
                      <span className={`open ${v.open ? 'yes' : 'no'}`}>
                        {v.open ? 'Open now' : 'Closed'}
                      </span>
                      <span className="tiny muted">{v.hours || 'Hours not listed'}</span>
                      <Link className="btn btn-ghost btn-sm" to={`/vet-profile?id=${v.id}`}>
                        View clinic
                      </Link>
                    </div>
                  </article>
                ))
              ) : (
                <div className="card glass empty">
                  <h3>No clinics match</h3>
                  <p>Try another area or specialty.</p>
                </div>
              )}
            </div>
          </div>

          <aside className="mapcard glass">
            <h2 className="sectitle">Static map illustration</h2>
            <div className="map">
              <svg
                viewBox="0 0 360 280"
                id="mapsvg"
                role="img"
                aria-label="Decorative map illustration, not showing real clinic locations"
              >
                <rect width="360" height="280" fill="#E8F1E9" />
                <path
                  d="M-20 62 C65 84 78 35 154 65 S270 93 380 42"
                  stroke="#D4E5D8"
                  strokeWidth="24"
                  fill="none"
                />
                <path
                  d="M-10 202 C66 156 112 221 184 182 S294 140 370 176"
                  stroke="#D4E5D8"
                  strokeWidth="20"
                  fill="none"
                />
                <path
                  d="M82 -20 C112 50 76 94 124 148 S153 240 130 300"
                  stroke="#FFFFFF"
                  strokeWidth="11"
                  fill="none"
                />
                <path
                  d="M269 -20 C230 50 292 103 244 151 S237 242 281 300"
                  stroke="#FFFFFF"
                  strokeWidth="11"
                  fill="none"
                />
                <path
                  d="M-10 128 C68 119 111 149 180 128 S281 109 370 123"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                  fill="none"
                />
                <path
                  d="M37 18 L46 259 M185 0 L176 280 M329 18 L317 256"
                  stroke="#C9D8CC"
                  strokeWidth="2"
                  strokeDasharray="5 7"
                  fill="none"
                />
              </svg>
              <span className="legend">Map preview · not to scale</span>
            </div>
            <p className="mapnote">
              This static illustration does not show real clinic locations. Contact clinics directly
              to confirm their address and directions.
            </p>
          </aside>
        </div>
      </div>
    </InnerLayout>
  );
}
