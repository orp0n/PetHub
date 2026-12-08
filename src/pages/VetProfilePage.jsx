import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';

export default function VetProfilePage() {
  const [searchParams] = useSearchParams();
  const { toast } = usePetHub();
  const id = searchParams.get('id') || '';
  const [v, setV] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get(`/vets/${encodeURIComponent(id)}`)
      .then((res) => {
        if (active) setV(res.data.vet);
      })
      .catch((err) => {
        toast(getApiError(err, 'Failed to load clinic details.'));
      });
    return () => {
      active = false;
    };
  }, [id, toast]);

  if (!v) {
    return (
      <InnerLayout activeNav="vets" pageClass="vet-profile-page" title="Clinic not found | PetHub">
        <div className="wrap card glass empty">
          <h3>Clinic not found</h3>
          <Link className="btn btn-ghost btn-sm" to="/vets">
            Browse clinics
          </Link>
        </div>
      </InnerLayout>
    );
  }

  return (
    <InnerLayout activeNav="vets" pageClass="vet-profile-page" title={`${v.name} | PetHub`}>
      <div className="wrap">
        <div className="pagehead">
          <div>
            <Link to="/vets" className="tiny" style={{ color: 'var(--rose-deep)', fontWeight: 650 }}>
              ← All vets
            </Link>
          </div>
        </div>

        <div className="vtop">
          <section className="vhead glass">
            <div className="logo" id="logo">
              {v.name.charAt(0)}
            </div>
            <h1 id="name">{v.name}</h1>
            <div className="vmeta" id="meta">
              <span>
                {v.area}, {v.city}
              </span>
              <span>·</span>
              <span style={{ color: '#A9705E' }}>
                ★ {v.rating} ({v.reviews} reviews)
              </span>
              <span>·</span>
              <span>{v.dist}</span>
            </div>
            <div style={{ marginTop: 14 }} id="status">
              <span className={`chip ${v.open ? '' : 'grey'}`}>
                {v.open ? 'Open now' : 'Closed now'}
              </span>
            </div>

            <div className="kv">
              <div>
                <span>Opening hours</span>
                <b id="hours">{v.hours}</b>
              </div>
              <div>
                <span>Consultation from</span>
                <b id="fee">{v.fee != null ? `BDT ${v.fee}` : 'Not listed'}</b>
              </div>
              <div>
                <span>Distance</span>
                <b id="dist">{v.dist || 'Not available'}</b>
              </div>
              <div>
                <span>Address</span>
                <b id="address">
                  {v.address || [v.area, v.city].filter(Boolean).join(', ') || 'Not listed'}
                </b>
              </div>
              <div>
                <span>Phone</span>
                <b id="phone">{v.phone || 'Not listed'}</b>
              </div>
            </div>

            <h2 style={{ fontSize: 15, margin: '22px 0 10px' }}>Services</h2>
            <div id="services" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {v.services.map((s) => (
                <span className="chip" key={s}>
                  {s}
                </span>
              ))}
            </div>

            <h2 style={{ fontSize: 15, margin: '22px 0 4px' }}>Doctors</h2>
            <div id="docwrap">
              {v.doctors.map((d) => (
                <div className="docrow" key={d.n}>
                  <div className="av">{d.n.split(' ').slice(-1)[0].charAt(0)}</div>
                  <div className="grow">
                    <b>{d.n}</b>
                    <p>
                      {d.s} · {d.exp} experience
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <b style={{ fontSize: 13.5 }}>BDT {d.fee}</b>
                    <p className="tiny muted" style={{ margin: '2px 0 0' }}>
                      consultation
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <aside className="callcard glass">
            <h2 className="sectitle">Contact the clinic</h2>
            <p className="tiny muted" style={{ margin: '0 0 12px' }}>
              Call to confirm the doctor's schedule before you travel.
            </p>
            {v.phone ? (
              <a
                className="btn btn-primary btn-block"
                id="call"
                href={'tel:' + v.phone.replace(/\s/g, '')}
              >
                Call now
              </a>
            ) : (
              <p className="tiny muted">Phone number not listed</p>
            )}
            {v.address ? (
              <a
                className="btn btn-ghost btn-block"
                id="directions"
                href={
                  'https://www.google.com/maps/search/' +
                  encodeURIComponent(`${v.name} ${v.address}`)
                }
                target="_blank"
                rel="noopener noreferrer"
                style={{ marginTop: 8 }}
              >
                Get directions
              </a>
            ) : (
              <p className="tiny muted">Exact address not listed</p>
            )}
            <hr className="hr" />
            <p className="tiny muted" style={{ margin: 0 }}>
              PetHub lists clinics but does not book appointments. Figures shown are indicative.
            </p>
          </aside>
        </div>
      </div>
    </InnerLayout>
  );
}
