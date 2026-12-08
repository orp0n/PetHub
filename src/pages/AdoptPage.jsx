import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { PawSvg, SearchIcon } from '../components/Icons';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { DB } from '../utils/db';
import { getSpeciesSearchType } from '../utils/petSearch';
import { BANGLADESH_DIVISIONS } from '../data/bangladeshDivisions';

export default function AdoptPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = usePetHub();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [type, setType] = useState(searchParams.get('type') || 'All');
  const [loc, setLoc] = useState(searchParams.get('loc') || 'Anywhere in Bangladesh');
  const [maxAge, setMaxAge] = useState('any');
  const [gender, setGender] = useState('Any');
  const [favOnly, setFavOnly] = useState(!!searchParams.get('fav'));
  const [listings, setListings] = useState([]);
  const [favs, setFavs] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/listings'), api.get('/favorites')])
      .then(([listRes, favRes]) => {
        if (!active) return;
        setListings(listRes.data.listings || []);
        setFavs(favRes.data.favorites || []);
      })
      .catch((err) => {
        toast(getApiError(err, 'Failed to load pets.'));
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const items = useMemo(() => {
    const searchType = getSpeciesSearchType(q);
    const effectiveType = searchType ?? type;
    const search = q.trim().toLowerCase();
    return listings.filter((p) => {
      if (effectiveType !== 'All' && p.species !== effectiveType) return false;
      if (gender !== 'Any' && p.gender !== gender) return false;
      if (favOnly && !favs.includes(p.id)) return false;
      if (search && searchType === null) {
        const t = [p.name, p.species, p.breed, p.shelter, p.place].join(' ').toLowerCase();
        if (!t.includes(search)) return false;
      }
      if (loc && loc !== 'Anywhere in Bangladesh') {
        if (!p.place.toLowerCase().includes(loc.toLowerCase())) return false;
      }
      if (maxAge === 'young' && !/mo/.test(p.age)) return false;
      if (maxAge === 'adult' && /mo/.test(p.age)) return false;
      return true;
    });
  }, [listings, type, gender, favOnly, favs, q, loc, maxAge]);

  const toggleFav = async (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await api.post('/favorites/toggle', { petId: id });
      setFavs(res.data.favorites || []);
      toast(res.data.added ? 'Saved to favourites' : 'Removed from favourites');
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const clearFilters = () => {
    setQ('');
    setType('All');
    setGender('Any');
    setLoc('Anywhere in Bangladesh');
    setMaxAge('any');
    setFavOnly(false);
  };

  return (
    <InnerLayout activeNav="adopt" pageClass="adopt-page" title="Adopt a pet | PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>Find your next companion</h1>
            <p>Every pet here comes from a verified shelter, rescue or owner in our network.</p>
          </div>
          <Link className="btn btn-primary" to="/post-pet">
            Post a pet for adoption
          </Link>
        </div>

        <div className="toolbar">
          <div className="tabs">
            {[
              { label: 'All', value: 'All' },
              { label: 'Dogs', value: 'Dogs' },
              { label: 'Cats', value: 'Cats' },
              { label: 'Other animals', value: 'Others' },
            ].map((t) => (
              <button
                key={t.value}
                type="button"
                className={type === t.value ? 'on' : ''}
                onClick={() => setType(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <label className="search">
            <SearchIcon />
            <input
              id="q"
              placeholder="Search by name, breed or shelter"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <button
            type="button"
            className={`btn btn-ghost btn-sm${favOnly ? ' btn-primary' : ''}`}
            id="favOnlyBtn"
            onClick={() => setFavOnly((f) => !f)}
          >
            ♥ Saved only
          </button>
        </div>

        <div className="filters">
          <aside className="side glass">
            <h4>Location</h4>
            <select className="inp" value={loc} onChange={(e) => setLoc(e.target.value)}>
              <option>Anywhere in Bangladesh</option>
              {BANGLADESH_DIVISIONS.map((division) => (
                <option key={division}>{division}</option>
              ))}
            </select>

            <h4>Age</h4>
            {[
              { value: 'any', label: 'Any age' },
              { value: 'young', label: 'Under 1 year' },
              { value: 'adult', label: '1 year and older' },
            ].map((opt) => (
              <label key={opt.value}>
                <input
                  type="radio"
                  name="age"
                  value={opt.value}
                  checked={maxAge === opt.value}
                  onChange={() => setMaxAge(opt.value)}
                />{' '}
                {opt.label}
              </label>
            ))}

            <h4>Gender</h4>
            {['Any', 'Female', 'Male'].map((g) => (
              <label key={g}>
                <input
                  type="radio"
                  name="g"
                  value={g}
                  checked={gender === g}
                  onChange={() => setGender(g)}
                />{' '}
                {g}
              </label>
            ))}

            <h4>Good to know</h4>
            <p className="tiny muted" style={{ margin: 0 }}>
              Listing details are added by the shelter. Always meet the pet before you adopt.
            </p>
          </aside>

          <div>
            <div className="rescount" id="rescount">
              {items.length} pet{items.length === 1 ? '' : 's'} found
            </div>
            <div className="petgrid" id="grid">
              {items.length ? (
                items.map((p) => {
                  const typeLabel = p.species === 'Others' ? 'Small pet' : p.species.slice(0, -1);
                  const isFav = favs.includes(p.id);
                  return (
                    <article
                      key={p.id}
                      className="petcard glass"
                      style={{ cursor: 'pointer' }}
                      onClick={(e) => {
                        if (e.target.closest('button') || e.target.closest('a')) return;
                        navigate(`/pet-details?id=${p.id}`);
                      }}
                    >
                      <div
                        className="petmedia"
                        style={{ background: `linear-gradient(150deg,${p.g[0]},${p.g[1]})` }}
                      >
                        {p.img ? (
                          <img
                            src={p.img}
                            alt={p.name}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              position: 'absolute',
                              inset: 0,
                            }}
                          />
                        ) : (
                          <PawSvg width={76} height={76} fill="rgba(255,255,255,.85)" />
                        )}
                        <span className="badge">{typeLabel}</span>
                        <button
                          type="button"
                          className={`fav${isFav ? ' on' : ''}`}
                          aria-label={`Save ${p.name}`}
                          onClick={(e) => toggleFav(e, p.id)}
                        >
                          ♥
                        </button>
                      </div>
                      <div className="petbody">
                        <h3>{p.name}</h3>
                        <div className="petmeta">
                          {p.breed} · {p.age}
                        </div>
                        <div className="petmeta">{p.place}</div>
                        <div className="airef">
                          AI condition <b>{DB.assess(p).score}/5</b>
                        </div>
                        <div className="petfoot">
                          <span className="chip">{p.shelter}</span>
                          <Link
                            to={`/pet-details?id=${p.id}`}
                            style={{ fontSize: 13, fontWeight: 650, color: 'var(--rose-deep)' }}
                          >
                            Meet {p.name}
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="card glass empty" style={{ gridColumn: '1/-1' }}>
                  <h3>No pets match those filters</h3>
                  <p>Try a wider location or clear the filters.</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </InnerLayout>
  );
}
