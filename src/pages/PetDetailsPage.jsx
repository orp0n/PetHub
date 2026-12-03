import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { PawSvg } from '../components/Icons';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { DB } from '../utils/db';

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
  const [favs, setFavs] = useState([]);
  const [sentReqs, setSentReqs] = useState([]);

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

  const ai = DB.assess(p);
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
              {p.img && (
                <img
                  src={p.img}
                  alt={p.name}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                />
              )}
              <PawSvg width={150} height={150} fill="rgba(255,255,255,.85)" />
            </div>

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
                Generated by PetHub's AI from the pet photo and the shelter's description. It is a
                recommendation only. Always meet the pet and speak to a vet before adopting.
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
