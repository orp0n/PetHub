import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';

export default function DashboardPage() {
  const { user, toast } = usePetHub();

  const [listings, setListings] = useState([]);
  const [sent, setSent] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [favs, setFavs] = useState([]);
  const [mypets, setMypets] = useState([]);
  const [notes, setNotes] = useState([]);

  const [pname, setPname] = useState('');
  const [pspecies, setPspecies] = useState('Dog');
  const [pbreed, setPbreed] = useState('');
  const [page, setPage] = useState('');
  const [pvax, setPvax] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      const [listRes, reqRes, favRes, petRes, noteRes] = await Promise.all([
        api.get('/listings'),
        api.get('/requests', { params: { email: user.email } }),
        api.get('/favorites'),
        api.get('/mypets'),
        api.get('/notifications'),
      ]);
      setListings(listRes.data.listings || []);
      setSent(reqRes.data.sent || []);
      setIncoming((reqRes.data.incoming || []).filter((r) => r.status === 'pending'));
      setFavs(favRes.data.favorites || []);
      setMypets(petRes.data.pets || []);
      setNotes(noteRes.data.notifications || []);
    } catch (err) {
      toast(getApiError(err, 'Failed to load dashboard.'));
    }
  }, [user.email, toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const first = user.name.split(' ')[0];
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const mine = listings.filter((l) => l.owner === user.email);
  const rec = listings.filter((l) => l.owner !== user.email).slice(0, 4);

  const removeListing = async (id) => {
    try {
      await api.delete(`/listings/${encodeURIComponent(id)}`);
      setListings((prev) => prev.filter((x) => x.id !== id));
      toast('Listing removed');
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const handleAddPet = async (e) => {
    e.preventDefault();
    const cleanName = pname.trim();
    if (cleanName.length < 2) {
      toast("Enter your pet's name.");
      return;
    }
    try {
      const res = await api.post('/mypets', {
        name: cleanName,
        species: pspecies,
        breed: pbreed.trim() || 'Mixed',
        age: page.trim() || '-',
        vax: pvax,
      });
      setMypets(res.data.pets || []);
      setPname('');
      setPspecies('Dog');
      setPbreed('');
      setPage('');
      setPvax('');
      toast('Pet added');
    } catch (err) {
      toast(getApiError(err));
    }
  };

  return (
    <InnerLayout activeNav="dash" pageClass="dashboard-page" title="Dashboard | PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1 id="hello">Welcome back, {first}</h1>
            <p id="today">{today}</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link className="btn btn-ghost" to="/my-requests">
              My requests
            </Link>
            <Link className="btn btn-ghost" to="/orders">
              My orders
            </Link>
            {user.role === 'Admin' && (
              <Link className="btn btn-ghost" id="adminBtn" to="/admin">
                Admin panel
              </Link>
            )}
            <Link className="btn btn-primary" to="/post-pet">
              Post a pet
            </Link>
          </div>
        </div>

        <div className="stats">
          <div className="stat glass">
            <b id="sPosts">{mine.length}</b>
            <span>My posts</span>
          </div>
          <div className="stat glass">
            <b id="sSent">{sent.length}</b>
            <span>Requests sent</span>
          </div>
          <div className="stat glass">
            <b id="sPending">{incoming.length}</b>
            <span>Waiting on me</span>
          </div>
          <div className="stat glass">
            <b id="sFavs">{favs.length}</b>
            <span>Saved pets</span>
          </div>
        </div>

        <div className="cols">
          <div className="stack">
            <section className="card glass">
              <h2 className="sectitle">
                My listings <Link to="/post-pet">Post another →</Link>
              </h2>
              <div id="myPosts">
                {mine.length ? (
                  mine.map((l) => (
                    <div className="postrow" key={l.id}>
                      <div
                        className="thumb"
                        style={{ background: `linear-gradient(150deg,${l.g[0]},${l.g[1]})` }}
                      ></div>
                      <div className="grow">
                        <h4>{l.name}</h4>
                        <p>
                          {l.breed} · {l.place} · posted {l.at}
                        </p>
                      </div>
                      <Link className="btn btn-ghost btn-sm" to={`/pet-details?id=${l.id}`}>
                        View
                      </Link>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => removeListing(l.id)}
                      >
                        Remove
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="empty" style={{ padding: '22px 0' }}>
                    <h3>You have not posted a pet yet</h3>
                    <p>Rehoming a pet is free and takes two minutes.</p>
                    <Link className="btn btn-primary btn-sm" to="/post-pet">
                      Post a pet
                    </Link>
                  </div>
                )}
              </div>
            </section>

            <section className="card glass">
              <h2 className="sectitle">
                My adoption requests <Link to="/my-requests">See all →</Link>
              </h2>
              <div id="reqSummary">
                {sent.length ? (
                  sent.slice(0, 4).map((r) => (
                    <div className="postrow" key={r.id}>
                      <div
                        className="thumb"
                        style={{ background: 'linear-gradient(150deg,#FFE2D2,#F7B79C)' }}
                      ></div>
                      <div className="grow">
                        <h4>{r.petName}</h4>
                        <p>
                          Sent {r.at} · {r.shelter}
                        </p>
                      </div>
                      <span
                        className={`chip ${
                          r.status === 'approved' ? '' : r.status === 'rejected' ? 'rose' : 'warn'
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="muted tiny" style={{ margin: '6px 0' }}>
                    No adoption requests sent yet.
                  </p>
                )}
              </div>
            </section>

            <section className="card glass">
              <h2 className="sectitle">
                Finding pets for you <Link to="/adopt">Browse all →</Link>
              </h2>
              <div className="petgrid recs" id="recs">
                {rec.map((l) => (
                  <article className="petcard glass" key={l.id}>
                    <div
                      className="petmedia"
                      style={{ background: `linear-gradient(150deg,${l.g[0]},${l.g[1]})` }}
                    >
                      <span className="badge">
                        {l.species === 'Others' ? 'Small pet' : l.species.slice(0, -1)}
                      </span>
                    </div>
                    <div className="petbody">
                      <h3>{l.name}</h3>
                      <div className="petmeta">
                        {l.breed} · {l.age}
                      </div>
                      <div className="petfoot">
                        <span className="chip">{l.shelter}</span>
                        <Link
                          to={`/pet-details?id=${l.id}`}
                          style={{ fontSize: 13, fontWeight: 650, color: 'var(--rose-deep)' }}
                        >
                          Meet {l.name}
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <div className="stack">
            <section className="card glass">
              <h2 className="sectitle">My pets</h2>
              <div id="myPets">
                {mypets.length ? (
                  mypets.map((p) => (
                    <div className="vetline" key={p.id}>
                      <div>
                        <b>{p.name}</b>
                        <div className="dueline">
                          {p.species} · {p.breed} · {p.age}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span className={`chip ${p.due && p.due <= 30 ? 'warn' : ''}`}>
                          {p.vax ? `${p.vax} · ` : ''}
                          {p.due !== undefined
                            ? p.due <= 0
                              ? 'due now'
                              : `due in ${p.due} days`
                            : 'no vaccination record'}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="muted tiny" style={{ margin: '6px 0' }}>
                    Add your pets to get vaccination reminders.
                  </p>
                )}
              </div>
              <form id="petForm" className="addpet" onSubmit={handleAddPet}>
                <input
                  className="inp"
                  id="pname2"
                  placeholder="Pet name"
                  value={pname}
                  onChange={(e) => setPname(e.target.value)}
                />
                <select
                  className="inp"
                  id="pspecies"
                  value={pspecies}
                  onChange={(e) => setPspecies(e.target.value)}
                >
                  <option>Dog</option>
                  <option>Cat</option>
                  <option>Other</option>
                </select>
                <input
                  className="inp"
                  id="pbreed"
                  placeholder="Breed"
                  value={pbreed}
                  onChange={(e) => setPbreed(e.target.value)}
                />
                <input
                  className="inp"
                  id="page2"
                  placeholder="Age, e.g. 2 yr"
                  value={page}
                  onChange={(e) => setPage(e.target.value)}
                />
                <input
                  className="inp"
                  id="pvax"
                  type="date"
                  title="Last vaccination date"
                  style={{ gridColumn: '1/-1' }}
                  value={pvax}
                  onChange={(e) => setPvax(e.target.value)}
                />
                <button className="btn btn-ghost btn-block" type="submit">
                  Add pet + vaccination
                </button>
              </form>
            </section>

            <section className="card glass">
              <h2 className="sectitle">
                Notifications <Link to="/notifications">See all →</Link>
              </h2>
              <div id="notes">
                {notes.slice(0, 3).map((n) => (
                  <div className="vetline" key={n.id}>
                    <div>
                      <b style={{ fontSize: 13.5 }}>{n.title}</b>
                      <div className="dueline">{n.at}</div>
                    </div>
                    {!n.read && <span className="chip rose">new</span>}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </InnerLayout>
  );
}
