import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';

export default function MyRequestsPage() {
  const [searchParams] = useSearchParams();
  const { user, toast, refresh } = usePetHub();
  const [mine, setMine] = useState([]);
  const [incoming, setIncoming] = useState([]);

  const loadRequests = useCallback(async () => {
    try {
      const res = await api.get('/requests', { params: { email: user.email } });
      setMine(res.data.sent || []);
      setIncoming(res.data.incoming || []);
    } catch (err) {
      toast(getApiError(err, 'Failed to load requests.'));
    }
  }, [user.email, toast]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  useEffect(() => {
    if (searchParams.get('sent')) {
      toast('Request sent. The shelter will call you.');
    }
  }, [searchParams, toast]);

  const pendingInCount = incoming.filter((r) => r.status === 'pending').length;

  const cancelRequest = async (id) => {
    try {
      await api.delete(`/requests/${encodeURIComponent(id)}`);
      toast('Request cancelled');
      loadRequests();
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const setStatus = async (id, status) => {
    try {
      await api.patch(`/requests/${encodeURIComponent(id)}`, { status });
      await refresh();
      toast('Marked as ' + status);
      loadRequests();
    } catch (err) {
      toast(getApiError(err));
    }
  };

  return (
    <InnerLayout activeNav="adopt" pageClass="my-requests-page" title="Adoption requests | PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>Adoption requests</h1>
            <p>Everything you sent, and everyone who asked about a pet you posted.</p>
          </div>
          <Link className="btn btn-primary" to="/adopt">
            Find a pet
          </Link>
        </div>

        <div className="split">
          <section className="card glass">
            <h2 className="sectitle">
              Requests I sent{' '}
              <span className="chip grey" id="sentCount">
                {mine.length}
              </span>
            </h2>
            <div id="sentList">
              {mine.length ? (
                mine.map((r) => (
                  <div className="reqrow" key={r.id}>
                    <div
                      className="thumb"
                      style={{
                        background: 'linear-gradient(150deg,#FFE2D2,#F7B79C)',
                        color: '#B0695E',
                      }}
                    >
                      ♥
                    </div>
                    <div className="grow">
                      <h4>
                        {r.petName}{' '}
                        <span className="muted" style={{ fontWeight: 400 }}>
                          · {r.shelter}
                        </span>
                      </h4>
                      <p>
                        Sent {r.at}
                        {r.msg ? ` · "${r.msg.slice(0, 60)}${r.msg.length > 60 ? '…' : ''}"` : ''}
                      </p>
                    </div>
                    <span className={`status ${r.status}`}>{r.status}</span>
                    {r.status === 'pending' && (
                      <div className="actions">
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => cancelRequest(r.id)}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="empty">
                  <h3>No requests yet</h3>
                  <p>Find a pet you like and send an adoption request.</p>
                  <Link className="btn btn-primary btn-sm" to="/adopt">
                    Browse pets
                  </Link>
                </div>
              )}
            </div>
          </section>

          <section className="card glass">
            <h2 className="sectitle">
              Requests for my posts{' '}
              <span className="chip warn" id="inCount">
                {pendingInCount}
              </span>
            </h2>
            <div id="incomingList">
              {incoming.length ? (
                incoming.map((r) => (
                  <div className="reqrow" key={r.id}>
                    <div
                      className="thumb"
                      style={{
                        background: 'linear-gradient(150deg,#DCEBE0,#A9CFB7)',
                        color: '#2F6B50',
                      }}
                    >
                      {r.fromName.charAt(0)}
                    </div>
                    <div className="grow">
                      <h4>
                        {r.fromName} wants {r.petName}
                      </h4>
                      <p>
                        {r.phone} · {r.at}
                      </p>
                    </div>
                    <span className={`status ${r.status}`}>{r.status}</span>
                    {r.status === 'pending' && (
                      <div className="actions">
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => setStatus(r.id, 'approved')}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => setStatus(r.id, 'rejected')}
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="empty">
                  <h3>No requests on your posts</h3>
                  <p>When someone asks to adopt a pet you posted, it appears here.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </InnerLayout>
  );
}
