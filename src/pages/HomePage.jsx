import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { PawSvg, PinIcon, SearchIcon } from '../components/Icons';
import { usePetHub } from '../context/PetHubContext';
import { getSpeciesSearchType } from '../utils/petSearch';
import { BANGLADESH_DIVISIONS } from '../data/bangladeshDivisions';

export default function HomePage() {
  const { user, logout, toast } = usePetHub();
  const navigate = useNavigate();

  const [condensed, setCondensed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeType, setActiveType] = useState('Dogs');
  const [query, setQuery] = useState('');
  const [loc, setLoc] = useState('Anywhere in Bangladesh');
  const [newsEmail, setNewsEmail] = useState('');
  const [favSet, setFavSet] = useState(() => new Set());
  const [pets, setPets] = useState([]);

  useEffect(() => {
    document.title = 'PetHub | Adopt, Shop & Care for Pets in Bangladesh';
    const onScroll = () => setCondensed(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/listings')
      .then((res) => {
        if (active && Array.isArray(res.data?.listings)) {
          setPets(
            res.data.listings.slice(0, 6).map((p) => ({
              ...p,
              type: p.species || p.type,
            }))
          );
        }
      })
      .catch((err) => {
        toast(getApiError(err, 'Failed to load pets.'));
      });
    return () => {
      active = false;
    };
  }, [toast]);

  useEffect(() => {
    if (!user) {
      setFavSet(new Set());
      return;
    }
    api
      .get('/favorites')
      .then((res) => {
        setFavSet(new Set(res.data?.favorites || []));
      })
      .catch(() => {});
  }, [user]);

  const handleSearch = () => {
    const searchType = getSpeciesSearchType(query);
    navigate(
      `/adopt?type=${encodeURIComponent(searchType ?? activeType)}&q=${encodeURIComponent(query.trim())}&loc=${encodeURIComponent(loc)}`
    );
  };

  const handleToggleFav = async (e, petId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast('Sign in to save pets to your favourites.');
      setTimeout(() => navigate('/login?next=' + encodeURIComponent('/')), 800);
      return;
    }
    try {
      const res = await api.post('/favorites/toggle', { petId });
      setFavSet(new Set(res.data?.favorites || []));
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const handleSoon = (e, label) => {
    e.preventDefault();
    toast(`${label} is coming in the next build step.`);
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    try {
      await api.post('/care/newsletter', { email: newsEmail });
      toast('You are on the list, one email every Monday.');
      setNewsEmail('');
    } catch (err) {
      toast(getApiError(err));
    }
  };

  return (
    <div className="home-page">
      <div className="ambient">
        <i></i>
        <i></i>
        <i></i>
      </div>
      <div className="grain"></div>

      <div className="strip">
        <div className="wrap">
          <span>Adopt · Shop · Care</span>
          <span>•</span>
          <span>
            <b>1,240+</b> pets found homes this year
          </span>
        </div>
      </div>

      <header className={`nav${condensed ? ' condensed' : ''}`} id="nav">
        <div className="wrap">
          <div className="navinner glass">
            <Link className="brand" to="/">
              <img className="brand-logo" src="/logos/cat-paw-logo.png" alt="" aria-hidden="true" />
              PetHub
            </Link>
            <nav className={`navlinks${menuOpen ? ' mobile-open' : ''}`}>
              <Link to="/adopt">Adopt</Link>
              <Link to="/shop">Shop</Link>
              <Link to="/vets">Vets</Link>
              <a href="#articles" onClick={() => setMenuOpen(false)}>
                Pet Care
              </a>
              <Link to="/adopt?fav=1">Favorites</Link>
            </nav>
            <div className="navactions">
              <Link className="btn btn-ghost btn-sm" to="/post-pet">
                Post a pet
              </Link>
              {user ? (
                <>
                  <Link className="btn btn-ghost btn-sm" id="signin" to="/dashboard">
                    Hi, {user.name.split(' ')[0]}
                  </Link>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    id="join"
                    onClick={() => logout()}
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link className="btn btn-ghost btn-sm" id="signin" to="/login">
                    Sign in
                  </Link>
                  <Link className="btn btn-primary btn-sm" id="join" to="/register">
                    Join free
                  </Link>
                </>
              )}
              <button
                className="burger"
                id="burger"
                aria-label="Menu"
                onClick={() => setMenuOpen((o) => !o)}
              >
                ☰
              </button>
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* HERO */}
        <div className="hero wrap">
          <span className="eyebrow">
            <span className="dot"></span>
            <span>Bangladesh's No1 pet platform</span>
          </span>
          <h1 className="wordmark">PetHub</h1>
          <p className="motto">Find your new best friend and everything they need.</p>
          <p className="lede">
            Adopt from verified shelters and rescues, shop food and supplies, find a vet near you, and
            keep every vaccination on time. One place, for every pet in your life.
          </p>

          <div className="searchwrap glass">
            <div className="seg" id="seg">
              {[
                { label: 'Dogs', type: 'Dogs' },
                { label: 'Cats', type: 'Cats' },
                { label: 'Other Animals', type: 'Others' },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  className={activeType === item.type ? 'on' : ''}
                  onClick={() => setActiveType(item.type)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="searchrow">
              <label className="field">
                <SearchIcon width={18} height={18} stroke="currentColor" strokeWidth={1.8} />
                <input
                  id="q"
                  placeholder="Breed, age or keyword"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSearch();
                  }}
                />
              </label>
              <label className="field">
                <PinIcon />
                <select id="loc" value={loc} onChange={(e) => setLoc(e.target.value)}>
                  <option>Anywhere in Bangladesh</option>
                  {BANGLADESH_DIVISIONS.map((division) => (
                    <option key={division}>{division}</option>
                  ))}
                </select>
              </label>
              <button className="btn btn-primary" id="searchBtn" onClick={handleSearch}>
                Search pets
              </button>
            </div>
          </div>
        </div>

        {/* PETS */}
        <section className="wrap" id="pets">
          <div className="sechead">
            <div>
              <h2>Finding pets for you</h2>
              <p>Fresh listings from shelters and owners near you</p>
            </div>
            <Link className="linkmore" to="/adopt">
              Browse all pets →
            </Link>
          </div>
          <div className="petrow" id="petrow">
            {pets.length ? pets.map((p) => (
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
                  {(p.images?.find(Boolean) || p.img) && (
                    <img
                      src={p.images?.find(Boolean) || p.img}
                      alt={p.name}
                      onError={(e) => {
                        e.currentTarget.hidden = true;
                      }}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        position: 'absolute',
                        inset: 0,
                      }}
                    />
                  )}
                  <PawSvg
                    className="pawmark"
                    width={76}
                    height={76}
                    fill="rgba(255,255,255,.85)"
                  />
                  <span className="badge">
                    {p.type === 'Others' ? 'Small pet' : p.type.slice(0, -1)}
                  </span>
                  <button
                    type="button"
                    className={`fav${favSet.has(p.id) ? ' on' : ''}`}
                    aria-label={`Save ${p.name}`}
                    onClick={(e) => handleToggleFav(e, p.id)}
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
                  <div className="petfoot">
                    <span className="chip">{p.shelter}</span>
                    <Link to={`/pet-details?id=${p.id}`}>Meet {p.name}</Link>
                  </div>
                </div>
              </article>
            )) : <p className="muted">No pets have been posted yet. Be the first to add one.</p>}
          </div>
        </section>

        {/* PROMOS */}
        <section className="wrap">
          <div className="promos">
            <div className="promo glass">
              <span className="tag">You've got this</span>
              <h3>Get tips for a smooth adoption</h3>
              <p>
                What to prepare, what to ask the shelter, and how to help a new pet settle in during
                their first week.
              </p>
              <a className="linkmore" href="#articles">
                Read the checklist →
              </a>
              <span className="blob" style={{ background: '#FFD3B8' }}></span>
            </div>
            <div className="promo glass">
              <span className="tag">Of happy tails</span>
              <h3>Stories from our community</h3>
              <p>
                Real adoptions, real people: see how families across Bangladesh found their
                companion.
              </p>
              <a className="linkmore" href="#stories">
                See stories →
              </a>
              <span className="blob" style={{ background: '#D5EFE2' }}></span>
            </div>
            <div className="promo glass">
              <span className="tag">A shelter pet</span>
              <h3>Donate a meal in one click</h3>
              <p>
                For every BDT 150, a shelter in our network feeds a waiting pet for a day.
              </p>
              <a className="linkmore" href="#donate" onClick={(e) => handleSoon(e, 'Donate')}>
                Donate a meal →
              </a>
              <span className="blob" style={{ background: '#C9DDF5' }}></span>
            </div>
          </div>
        </section>

        {/* FEATURE */}
        <section className="wrap" id="stories">
          <div className="feature">
            <div className="art">
              <span className="glow2"></span>
              <span className="stamp">Since 1996</span>
              <PawSvg className="bigpaw" fill="rgba(255,255,255,.9)" />
              <div className="ministats">
                <div>
                  <b>1,240</b>
                  <span>Adoptions</span>
                </div>
                <div>
                  <b>68</b>
                  <span>Shelters</span>
                </div>
                <div>
                  <b>30 yrs</b>
                  <span>Of happy tails</span>
                </div>
              </div>
              <div className="artcopy">
                <h3>Thirty years of joy and a thousand new beginnings</h3>
                <p>
                  From the first shelter that joined us to the 1,240 pets who found homes this year,
                  every tail wag started with a listing on PetHub.
                </p>
                <a className="linkmore" href="#stories" style={{ marginTop: 14, color: '#7A2F25' }}>
                  Read adoption stories →
                </a>
              </div>
            </div>
            <div className="side">
              <div className="quotecard glass">
                <p className="quote">
                  "I found Mithu on a Tuesday, met her on Friday, and she has not left my side
                  since. The shelter told me everything I needed before I even asked."
                </p>
                <div className="who">
                  <span className="av">N</span>
                  <span>Nusrat, adopted a cat in Dhaka</span>
                </div>
              </div>
              <div className="quotecard glass">
                <p className="quote">
                  "Posting our rescues here brought four times more adoption requests than our
                  Facebook page ever did."
                </p>
                <div className="who">
                  <span className="av">P</span>
                  <span>Paws of Chattogram, shelter partner</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* POST CTA */}
        <section className="wrap" id="post">
          <div className="postcta glass">
            <div>
              <span
                className="tag"
                style={{
                  fontSize: 11,
                  letterSpacing: '.18em',
                  textTransform: 'uppercase',
                  fontWeight: 700,
                  color: '#A8574A',
                }}
              >
                Free rehoming
              </span>
              <h2>Have a pet that needs a new home?</h2>
              <p>Post the details, add a photo, and let the right family find them. Free, always.</p>
            </div>
            <Link className="btn btn-primary" to="/post-pet">
              Post a pet for adoption
            </Link>
          </div>
        </section>

        {/* ARTICLES */}
        <section className="wrap" id="articles">
          <div className="sechead">
            <div>
              <h2>Care guides</h2>
              <p>Practical advice from our vets</p>
            </div>
          </div>
          <div className="articles">
            <a
              className="article glass"
              href="#dog-care"
              onClick={(e) => handleSoon(e, 'Dog care guide')}
            >
              <span className="ic" style={{ background: '#FFEBE2', color: '#D9583F' }}>
                <PawSvg width={26} height={26} />
              </span>
              <div>
                <h3>Dog adoption &amp; care</h3>
                <p>Feeding, training and vaccination schedules for your new dog.</p>
              </div>
            </a>
            <a
              className="article glass"
              href="#cat-care"
              onClick={(e) => handleSoon(e, 'Cat care guide')}
            >
              <span className="ic" style={{ background: '#E7F1FF', color: '#3E6EA8' }}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M5 4l3 3h8l3-3v7a7 7 0 0 1-14 0V4Z" />
                </svg>
              </span>
              <div>
                <h3>Cat adoption &amp; care</h3>
                <p>Litter, diet and what to expect in the first month.</p>
              </div>
            </a>
          </div>
        </section>

        {/* CTA */}
        <section className="wrap">
          <div className="cta glass">
            <div>
              <h2>Every week, new pets need a home.</h2>
              <p>Get a short email with the ones near you - no spam, one message a week.</p>
            </div>
            <form className="ctaform" id="news" onSubmit={handleNewsletter}>
              <input
                type="email"
                required
                placeholder="you@email.com"
                aria-label="Email"
                value={newsEmail}
                onChange={(e) => setNewsEmail(e.target.value)}
              />
              <button className="btn btn-primary" type="submit">
                Notify me
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div className="foot glass">
            <div className="footgrid">
              <div>
                <Link className="brand" to="/" style={{ marginBottom: 12 }}>
                  <span className="paw">
                    <PawSvg />
                  </span>
                  PetHub
                </Link>
                <p
                  style={{
                    fontSize: 13,
                    color: 'var(--muted)',
                    lineHeight: 1.6,
                    margin: '10px 0 0',
                    maxWidth: 260,
                  }}
                >
                  A pet care and adoption platform for Bangladesh built with shelters, vets and
                  pet owners.
                </p>
              </div>
              <div>
                <h4>Resources</h4>
                <ul>
                  <li>
                    <a href="#faqs" onClick={(e) => handleSoon(e, 'FAQs')}>
                      FAQs
                    </a>
                  </li>
                  <li>
                    <a href="#news" onClick={(e) => handleSoon(e, 'News')}>
                      News center
                    </a>
                  </li>
                  <li>
                    <a href="#contact" onClick={(e) => handleSoon(e, 'Contact')}>
                      Contact us
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h4>Adopt or get involved</h4>
                <ul>
                  <li>
                    <Link to="/adopt">Adopting pets</Link>
                  </li>
                  <li>
                    <a href="#shelters" onClick={(e) => handleSoon(e, 'Shelters')}>
                      Animal shelters &amp; rescues
                    </a>
                  </li>
                  <li>
                    <a href="#donate" onClick={(e) => handleSoon(e, 'Donate')}>
                      Donate
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h4>Dogs</h4>
                <ul>
                  <li>
                    <Link to="/adopt?type=Dogs">Dog adoption</Link>
                  </li>
                  <li>
                    <a href="#dog-breeds" onClick={(e) => handleSoon(e, 'Breeds')}>
                      Breeds
                    </a>
                  </li>
                  <li>
                    <a href="#dog-health" onClick={(e) => handleSoon(e, 'Dog health')}>
                      Health &amp; wellness
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h4>Cats</h4>
                <ul>
                  <li>
                    <Link to="/adopt?type=Cats">Cat adoption</Link>
                  </li>
                  <li>
                    <a href="#cat-breeds" onClick={(e) => handleSoon(e, 'Breeds')}>
                      Breeds
                    </a>
                  </li>
                  <li>
                    <a href="#cat-health" onClick={(e) => handleSoon(e, 'Cat health')}>
                      Health &amp; wellness
                    </a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="footbottom">
              <span>© 2026 PetHub. A student project for SE-331, Fall 2026.</span>
              <span>Terms · Privacy · Cookies</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
