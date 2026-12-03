import { useCallback, useEffect, useState } from 'react';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'adoption', label: 'Adoption' },
  { key: 'health', label: 'Health' },
  { key: 'system', label: 'System' },
];

export default function NotificationsPage() {
  const { refresh, toast } = usePetHub();
  const [filter, setFilter] = useState('all');
  const [notifications, setNotifications] = useState([]);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      toast(getApiError(err, 'Failed to load notifications.'));
    }
  }, [toast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const list = filter === 'all' ? notifications : notifications.filter((n) => n.type === filter);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    try {
      const res = await api.post('/notifications/mark-read');
      setNotifications(res.data.notifications || []);
      await refresh();
      toast('All marked as read');
    } catch (err) {
      toast(getApiError(err));
    }
  };

  return (
    <InnerLayout
      activeNav="dash"
      pageClass="notifications-page"
      title="Notifications | PetHub"
    >
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>
              Notifications{' '}
              <span className="chip rose" id="unread">
                {unreadCount}
              </span>
            </h1>
            <p>Orders, bookings, adoption requests and vaccination reminders.</p>
          </div>
          <button type="button" className="btn btn-ghost" id="mark" onClick={markAllRead}>
            Mark all as read
          </button>
        </div>

        <div className="tabs">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={filter === f.key ? 'on' : ''}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <section className="card glass">
          <div id="list">
            {list.length ? (
              list.map((n) => (
                <div className="nrow" key={n.id}>
                  <div
                    className="nicon"
                    style={{
                      background:
                        n.type === 'adoption'
                          ? '#FFE7E2'
                          : n.type === 'health'
                          ? '#E6F4EC'
                          : '#EFEAEC',
                    }}
                  >
                    {n.type === 'adoption' ? '♥' : n.type === 'health' ? '✚' : 'ℹ'}
                  </div>
                  <div className="grow">
                    <h4>{n.title}</h4>
                    <p>{n.body}</p>
                    <p className="tiny" style={{ marginTop: 6 }}>
                      {n.at}
                    </p>
                  </div>
                  {!n.read && <span className="dot"></span>}
                </div>
              ))
            ) : (
              <div className="empty">
                <h3>Nothing here</h3>
                <p>Updates about orders, bookings and adoption requests will appear here.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </InnerLayout>
  );
}
