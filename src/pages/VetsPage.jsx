import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { SearchIcon } from '../components/Icons';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';

const CITIES = [
  { value: 'All', label: 'All cities' },
  { value: 'Dhaka', label: 'Dhaka' },
  { value: 'Chattogram', label: 'Chattogram' },
  { value: 'Sylhet', label: 'Sylhet' },
];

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
          <h1>Vets near you</h1>
          <p>
            Hospitals and doctors across Bangladesh hours, services and consultation fees, all in
            one list. Call them directly.
          </p>
        </section>

        <div className="vbar">
          <label className="search">
            <SearchIcon />
            <input
              id="q"
              placeholder="Search hospital, area or service"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <div className="chipsrow">
            {CITIES.map((c) => (
              <button
                key={c.value}
                type="button"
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
                    <div className="vlogo">{v.name.charAt(0)}</div>
                    <div className="grow">
                      <h3>{v.name}</h3>
                      <div className="vmeta">
                        <span>
                          {v.area}, {v.city}
                        </span>
                        <span>·</span>
                        <span style={{ color: '#A9705E' }}>
                          {renderStars(v.rating)} {v.rating}
                        </span>
                        <span>·</span>
                        <span>{v.dist}</span>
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
                      <span className="tiny muted">{v.hours}</span>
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
            <h2 className="sectitle">Nearby map</h2>
            <div className="map">
              <svg viewBox="0 0 360 280" id="mapsvg">
                <rect width="360" height="280" fill="none" />
                <path d="M0 190 L360 150" stroke="#C4D8C9" strokeWidth="16" fill="none" />
                <path d="M120 0 L150 280" stroke="#C4D8C9" strokeWidth="12" fill="none" />
                <path d="M250 0 L230 280" stroke="#D3E3D7" strokeWidth="9" fill="none" />
                {list.map((v, i) => {
                  const x = 44 + ((i * 93) % 218);
                  const y = 54 + ((i * 59) % 168);
                  return (
                    <g key={v.id}>
                      <circle cx={x} cy={y} r="9" fill="#4E9B78" opacity=".18" />
                      <circle cx={x} cy={y} r="5" fill="#2F6B50" />
                      <text x={x + 10} y={y + 4} fontSize="9" fill="#3F5A4A" fontFamily="Inter">
                        {v.area}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <span className="legend">● Vet hospital</span>
            </div>
            <p className="mapnote">
              Pins show the clinics in the list. Exact locations are confirmed by phone.
            </p>
          </aside>
        </div>
      </div>
    </InnerLayout>
  );
}
