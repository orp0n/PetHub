import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { PawSvg } from '../components/Icons';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { DB } from '../utils/db';

// How much the photo health score (0-100) can move the 0-5 AI score: 100 adds +0.5, 50 adds 0, 0 subtracts 0.5.
const PHOTO_WEIGHT = 1.0;

export default function PetDetailsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, toast, refresh } = usePetHub();

  const id = searchParams.get('id') || 'l1';

  const [p, setP] = useState({
    id: '',
    name: '',
    species: '',
    breed: '',
    age: '',
    gender: '',
    place: '',
    shelter: '',
    health: '',
    desc: '',
    g: ['#FFE2D2', '#F7B79C'],
  });
  const [similar, setSimilar] = useState([]);
  const [photoScoreFailed, setPhotoScoreFailed] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [favs, setFavs] = useState([]);
  const [sentReqs, setSentReqs] = useState([]);
  const photoTriggerRef = useRef(null);

  const [rname, setRname] = useState(user?.name || '');
  const [raddr, setRaddr] = useState('');
  const [rphone, setRphone] = useState('');
  const [rmsg, setRmsg] = useState('');

  useEffect(() => {
    if (searchParams.get('posted')) {
      const t = setTimeout(() => toast('Your listing is live. Share it with adopters.'), 400);
      return () => clearTimeout(t);
    }
  }, [searchParams, toast]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get(`/listings/${encodeURIComponent(id)}`),
      api.get('/favorites'),
      api.get('/requests', { params: { email: user.email } }),
    ])
      .then(([petRes, favRes, reqRes]) => {
        if (!active) return;
        setP(petRes.data.listing);
        setSelectedPhoto(0);
        setSimilar(petRes.data.similar || []);
        setFavs(favRes.data.favorites || []);
        setSentReqs(reqRes.data.sent || []);
      })
      .catch((err) => {
        toast(getApiError(err, 'Failed to load pet details.'));
      });
    return () => {
      active = false;
    };
  }, [id, user.email, toast]);

  useEffect(() => {
    const photos = p.images?.length ? p.images : p.img ? [p.img] : [];
    if (String(p.id) !== String(id) || !photos.length || typeof p.photoScore === 'number') {
      return undefined;
    }

    let active = true;
    setPhotoScoreFailed(false);
    api
      .post(`/listings/${encodeURIComponent(p.id)}/photo-score`)
      .then((res) => {
        if (active) {
          setP((current) => ({ ...current, photoScore: Number(res.data.photoScore) }));
        }
      })
      .catch((err) => {
        if (active) {
          setPhotoScoreFailed(true);
          console.error('Automatic photo health assessment failed:', getApiError(err));
        }
      });
    return () => {
      active = false;
    };
  }, [id, p.id, p.img, p.images, p.photoScore]);

  useEffect(() => {
    if (!photoOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setPhotoOpen(false);
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      photoTriggerRef.current?.focus();
    };
  }, [photoOpen]);

  if (!p.id) {
    return (
      <InnerLayout activeNav="adopt" pageClass="pet-details-page" title="Pet not found | PetHub">
        <div className="wrap card glass empty">
          <h3>Pet not found</h3>
          <Link className="btn btn-ghost btn-sm" to="/adopt">
            Browse available pets
          </Link>
        </div>
      </InnerLayout>
    );
  }

  const photos = p.images?.length ? p.images : p.img ? [p.img] : [];
  const baseAi = DB.assess(p);
  const photoBonus = typeof p.photoScore === 'number' ? (p.photoScore / 100 - 0.5) * PHOTO_WEIGHT : 0;
  const hasPhotoScore = typeof p.photoScore === 'number';
  const photoFactor = hasPhotoScore
    ? {
        label: 'Photo health score',
        note: `${p.photoScore}/100 · ${p.photoScore >= 80 ? 'Good' : p.photoScore >= 50 ? 'Needs attention' : 'Vet check advised'}`,
        ok: p.photoScore >= 80,
      }
    : {
        label: 'Photo health score',
        note: photos.length
          ? photoScoreFailed
            ? 'Could not check · try Cocoa'
            : 'Checking photo automatically…'
          : 'No photos',
        ok: false,
      };
  // The photo health score row goes right after the "Photo provided" row (or at the end if that row is missing).
  const photoRow = baseAi.factors.findIndex((f) => /^photo/i.test(f.label));
  const factors = [...baseAi.factors];
  factors.splice(photoRow >= 0 ? photoRow + 1 : factors.length, 0, photoFactor);
  const ai = {
    ...baseAi,
    score: Math.min(5, Math.max(0, baseAi.score + photoBonus)),
    factors,
  };
  const isFav = favs.includes(p.id);
  const sent = sentReqs.filter((r) => r.listingId === p.id);

  const toggleFav = async () => {
    try {
      const res = await api.post('/favorites/toggle', { petId: p.id });
      setFavs(res.data.favorites || []);
      toast(res.data.added ? 'Saved to favourites' : 'Removed from favourites');
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const handleRequest = async (e) => {
    e.preventDefault();
    const cleanName = rname.trim();
    const cleanAddr = raddr.trim();
    const cleanPhone = rphone.trim();
    const cleanMsg = rmsg.trim();

    if (cleanName.length < 2) {
      toast('Enter your name.');
      return;
    }
    if (cleanAddr.length < 6) {
      toast('Enter your address.');
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      toast('Enter a valid mobile number (01XXXXXXXXX).');
      return;
    }

    try {
      await api.post('/requests', {
        listingId: p.id,
        petName: p.name,
        shelter: p.shelter,
        owner: p.owner,
        from: user.email,
        fromName: cleanName,
        phone: cleanPhone,
        address: cleanAddr,
        msg: cleanMsg,
      });
      await refresh();
      navigate('/my-requests?sent=1');
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const labelClass = ai.score >= 4.5 ? '' : ai.score >= 3.5 ? '' : ai.score >= 2.5 ? 'warn' : 'low';

  return (
    <InnerLayout activeNav="adopt" pageClass="pet-details-page" title={`${p.name} | PetHub`}>
      <div className="wrap">
        <div className="pagehead">
          <div>
            <Link to="/adopt" className="tiny" style={{ color: 'var(--rose-deep)', fontWeight: 650 }}>
              ← Back to all pets
            </Link>
            <h1 id="pname" style={{ marginTop: 8 }}>
              {p.name}
            </h1>
            <p id="pmeta">
              {p.breed} · {p.age} · {p.gender}
            </p>
          </div>
          <button
            type="button"
            className={`btn btn-ghost${isFav ? ' btn-primary' : ''}`}
            id="favBtn"
            onClick={toggleFav}
          >
            {isFav ? '♥ Saved' : '♡ Save'}
          </button>
        </div>

        <div className="detail">
          <div>
            <div
              className="hero-pet glass"
              id="phero"
              style={{ background: `linear-gradient(150deg,${p.g[0]},${p.g[1]})` }}
            >
              {photos.length ? (
                <>
                  <img src={photos[selectedPhoto]} alt={`${p.name} photo ${selectedPhoto + 1}`} />
                  <button
                    ref={photoTriggerRef}
                    type="button"
                    className="hero-photo-open"
                    aria-label={`View ${p.name} photo ${selectedPhoto + 1} full screen`}
                    onClick={() => setPhotoOpen(true)}
                  />
                </>
              ) : (
                <PawSvg width={150} height={150} fill="rgba(255,255,255,.85)" />
              )}
            </div>
            {photos.length > 1 && (
              <div className="pet-photo-thumbnails" aria-label="Pet photos">
                {photos.map((photo, index) => (
                  <button
                    key={index}
                    type="button"
                    className={`pet-photo-thumbnail${index === selectedPhoto ? ' on' : ''}`}
                    aria-label={`Show photo ${index + 1}`}
                    aria-pressed={index === selectedPhoto}
                    onClick={() => setSelectedPhoto(index)}
                  >
                    <img src={photo} alt="" />
                  </button>
                ))}
              </div>
            )}
            {photoOpen && (
              <div
                className="pet-photo-lightbox"
                role="dialog"
                aria-modal="true"
                aria-label={`${p.name} photo`}
                onClick={() => setPhotoOpen(false)}
              >
                <button
                  type="button"
                  className="pet-photo-lightbox-close"
                  aria-label="Close full-screen photo"
                  autoFocus
                  onClick={() => setPhotoOpen(false)}
                >
                  ×
                </button>
                <img
                  src={photos[selectedPhoto]}
                  alt={`${p.name} photo ${selectedPhoto + 1}`}
                  onClick={(event) => event.stopPropagation()}
                />
                {photos.length > 1 && (
                  <span className="pet-photo-lightbox-count">
                    {selectedPhoto + 1} / {photos.length}
                  </span>
                )}
              </div>
            )}

            <section className="aicard glass">
              <div className="aitop">
                <span className="aibadge">AI overview</span>
                <div className="aiscore">
                  <b id="aiScore">{ai.score.toFixed(1)}</b>
                  <span>/ 5</span>
                  <em id="aiLabel" className={labelClass}>
                    {ai.label}
                  </em>
                </div>
              </div>
              <div className="aibar">
                <i id="aifill" style={{ width: `${(ai.score / 5) * 100}%` }}></i>
              </div>
              <ul className="aifactors" id="aiFactors">
                {ai.factors.map((f) => (
                  <li key={f.label} className={f.ok ? 'ok' : 'no'}>
                    <span>{f.ok ? '✓' : '!'}</span>
                    {f.label}
                    <em>{f.note}</em>
                  </li>
                ))}
              </ul>
              <p className="tiny muted" style={{ margin: '14px 0 0' }}>
                PetHub automatically checks the listing photos for visible health concerns. This
                is a recommendation, not a diagnosis. For a manual photo check, use{' '}
                <Link to="/cocoa">Cocoa</Link>. Always meet the pet and speak to a vet before
                adopting.
              </p>
            </section>

            <div className="card glass" style={{ marginTop: 14 }}>
              <h2 style={{ fontSize: 19, marginBottom: 8 }}>About this pet</h2>
              <p className="desc" id="pdesc">
                {p.desc}
              </p>
              <div className="facts">
                <div className="fact">
                  <span>Breed</span>
                  <b id="fbreed">{p.breed}</b>
                </div>
                <div className="fact">
                  <span>Age</span>
                  <b id="fage">{p.age}</b>
                </div>
                <div className="fact">
                  <span>Gender</span>
                  <b id="fgender">{p.gender}</b>
                </div>
                <div className="fact">
                  <span>Health</span>
                  <b id="fhealth">{p.health}</b>
                </div>
                <div className="fact">
                  <span>Location</span>
                  <b id="fplace">{p.place}</b>
                </div>
                <div className="fact">
                  <span>Species</span>
                  <b id="fspecies">{p.species}</b>
                </div>
              </div>
              <div className="shelter">
                <div className="av" id="sav">
                  {p.shelter.charAt(0)}
                </div>
                <div>
                  <h4 style={{ fontSize: 14 }} id="sname">
                    {p.shelter}
                  </h4>
                  <p className="tiny muted" style={{ margin: '2px 0 0' }}>
                    Verified shelter partner · replies within 2 days
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="reqform glass">
              <h3>Ask to adopt</h3>
              <p className="sub">Send a short request. The shelter will call you.</p>
              <div id="reqwrap">
                {sent.length ? (
                  <>
                    <div className="chip warn">Request already sent</div>
                    <p className="tiny muted" style={{ marginTop: 10 }}>
                      You asked to adopt {p.name} on {sent[0].at}. The shelter will reply to your
                      phone number.
                    </p>
                    <Link
                      className="btn btn-ghost btn-block"
                      to="/my-requests"
                      style={{ marginTop: 8 }}
                    >
                      See my requests
                    </Link>
                  </>
                ) : (
                  <>
                    <form id="reqform" onSubmit={handleRequest}>
                      <label className="fld" htmlFor="rname">
                        Your name
                      </label>
                      <input
                        className="inp"
                        id="rname"
                        placeholder="Full name"
                        value={rname}
                        onChange={(e) => setRname(e.target.value)}
                      />
                      <label className="fld" htmlFor="raddr">
                        Address
                      </label>
                      <input
                        className="inp"
                        id="raddr"
                        placeholder="House, road, area, city"
                        value={raddr}
                        onChange={(e) => setRaddr(e.target.value)}
                      />
                      <label className="fld" htmlFor="rphone">
                        Mobile number
                      </label>
                      <input
                        className="inp"
                        id="rphone"
                        placeholder="01XXXXXXXXX"
                        inputMode="numeric"
                        value={rphone}
                        onChange={(e) => setRphone(e.target.value)}
                      />
                      <label className="fld" htmlFor="rmsg">
                        Message to the shelter
                      </label>
                      <textarea
                        className="inp"
                        id="rmsg"
                        placeholder="Tell them a little about your home and experience with pets."
                        value={rmsg}
                        onChange={(e) => setRmsg(e.target.value)}
                      ></textarea>
                      <button className="btn btn-primary btn-block" type="submit">
                        Send adoption request
                      </button>
                    </form>
                    <p className="tiny muted" style={{ marginTop: 10 }}>
                      By sending a request you agree to be contacted by the shelter.
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="card glass" style={{ marginTop: 14 }}>
              <h2 style={{ fontSize: 16, marginBottom: 10 }}>Similar pets</h2>
              <div className="minilist" id="similar">
                {similar.length ? (
                  similar.map((s) => (
                    <Link key={s.id} to={`/pet-details?id=${s.id}`} className="mini">
                      <span
                        className="mthumb"
                        style={{ background: `linear-gradient(150deg,${s.g[0]},${s.g[1]})` }}
                      ></span>
                      <span className="grow">
                        <b>{s.name}</b>
                        <span className="tiny muted" style={{ display: 'block' }}>
                          {s.breed} · {s.age} · {s.place}
                        </span>
                      </span>
                      <span className="tiny" style={{ color: 'var(--rose-deep)', fontWeight: 650 }}>
                        View →
                      </span>
                    </Link>
                  ))
                ) : (
                  <p className="muted tiny">No similar pets right now.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </InnerLayout>
  );
}
