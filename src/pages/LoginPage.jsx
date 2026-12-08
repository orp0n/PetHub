import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { LockIcon, MailIcon, PawSvg } from '../components/Icons';
import { usePetHub } from '../context/PetHubContext';
import { DB, normalizeNextPath } from '../utils/db';

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refresh } = usePetHub();

  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Sign in | PetHub';
  }, []);

  const next = normalizeNextPath(searchParams.get('next'));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !pass) {
      setError('Enter your email and password.');
      return;
    }
    try {
      const res = await api.post('/auth/login', { email: cleanEmail, password: pass });
      const u = res.data.user;
      DB.set('pethub_user', {
        name: u.name,
        email: u.email,
        role: u.role || 'Customer',
        avatar: u.avatar || '',
      });
      await refresh();
      navigate(u.role === 'Admin' ? '/admin' : next);
    } catch (err) {
      setError(getApiError(err, 'Unable to sign in.'));
    }
  };

  return (
    <div className="auth-page login-page">
      <div className="shell">
        <div className="panel glass">
          <Link className="brand" to="/" style={{ marginBottom: 22 }}>
            <span className="paw">
              <PawSvg />
            </span>
            PetHub
          </Link>
          <h1>Welcome back</h1>
          <p className="sub">Sign in to post pets, shop and book services.</p>

          <div className={`err${error ? ' on' : ''}`} id="err">
            {error}
          </div>

          <form id="form" noValidate onSubmit={handleSubmit}>
            <label htmlFor="email">Email or phone</label>
            <div className="field">
              <MailIcon />
              <input
                id="email"
                type="text"
                placeholder="you@email.com"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <label htmlFor="pass">Password</label>
            <div className="field">
              <LockIcon />
              <input
                id="pass"
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
              />
            </div>
            <div className="row">
              <label>
                <input
                  type="checkbox"
                  id="remember"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />{' '}
                Remember me
              </label>
              <a
                href="#forgot"
                id="forgot"
                style={{ fontWeight: 600, color: '#C7402F' }}
                onClick={(e) => {
                  e.preventDefault();
                  setError('Password reset is not available in this build yet.');
                }}
              >
                Forgot password?
              </a>
            </div>
            <button className="btn btn-primary" type="submit">
              Sign in
            </button>
          </form>

          <p className="footnote">
            New to PetHub?{' '}
            <Link to="/register" style={{ color: '#C7402F', fontWeight: 650 }}>
              Create a free account
            </Link>
          </p>
        </div>

        <div className="side glass">
          <span className="glow"></span>
          <div>
            <h2>
              One account,
              <br />
              every pet in your life.
            </h2>
            <p>
              Post a pet for adoption, keep vaccination records, track orders and book grooming.
              all in one place.
            </p>
            <ul className="perks">
              <li>
                <span className="dot">✓</span> Post pets for adoption and reply to requests
              </li>
              <li>
                <span className="dot">✓</span> Shop food, toys and medicine with bKash or Nagad
              </li>
              <li>
                <span className="dot">✓</span> Find a vet hospital near you
              </li>
              <li>
                <span className="dot">✓</span> Get vaccination reminders for every pet
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
