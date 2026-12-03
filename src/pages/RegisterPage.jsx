import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import { LockIcon, MailIcon, PawSvg, PhoneIcon, UserIcon } from '../components/Icons';
import { usePetHub } from '../context/PetHubContext';
import { DB, normalizeNextPath } from '../utils/db';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refresh } = usePetHub();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pass, setPass] = useState('');
  const [role, setRole] = useState('Customer');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    document.title = 'Create your account | PetHub';
  }, []);

  const next = normalizeNextPath(searchParams.get('next'));

  const fail = (m) => {
    setError(m);
    setOk('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    setError('');
    if (cleanName.length < 2) return fail('Please enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return fail('That email address does not look right.');
    if (pass.length < 6) return fail('Use at least 6 characters for your password.');

    try {
      const res = await api.post('/auth/register', {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password: pass,
        role,
      });
      const u = res.data.user;
      DB.set('pethub_user', { name: u.name, email: u.email, role: u.role });
      await refresh();

      setOk(`Account created. Welcome, ${cleanName.split(' ')[0]}! Taking you to the home page…`);
      setTimeout(() => navigate(next), 900);
    } catch (err) {
      fail(getApiError(err, 'Unable to create account.'));
    }
  };

  return (
    <div className="auth-page register-page">
      <div className="shell">
        <div className="side glass">
          <span className="glow"></span>
          <Link className="brand" to="/">
            <span className="paw">
              <PawSvg />
            </span>
            PetHub
          </Link>
          <h2>Start with one free account.</h2>
          <p>
            Post a pet for adoption, buy supplies and keep every vaccination on time. The same
            account works for all of it.
          </p>
          <div className="statrow">
            <div>
              <b>1,240+</b>
              <span>Pets adopted</span>
            </div>
            <div>
              <b>68</b>
              <span>Shelters</span>
            </div>
            <div>
              <b>320</b>
              <span>Vets &amp; clinics</span>
            </div>
          </div>
        </div>

        <div className="panel glass">
          <h1>Create your account</h1>
          <p className="sub">It takes less than a minute.</p>

          <div className={`err${error ? ' on' : ''}`} id="err">
            {error}
          </div>
          <div className={`msg${ok ? ' on' : ''}`} id="ok">
            {ok}
          </div>

          <form id="form" noValidate onSubmit={handleSubmit}>
            <label htmlFor="name">Full name</label>
            <div className="field">
              <UserIcon />
              <input
                id="name"
                placeholder="Your name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="two">
              <div>
                <label htmlFor="email">Email</label>
                <div className="field">
                  <MailIcon />
                  <input
                    id="email"
                    type="email"
                    placeholder="you@email.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="phone">Phone</label>
                <div className="field">
                  <PhoneIcon />
                  <input
                    id="phone"
                    placeholder="01XXXXXXXXX"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <label htmlFor="pass">Password</label>
            <div className="field">
              <LockIcon />
              <input
                id="pass"
                type="password"
                placeholder="At least 6 characters"
                autoComplete="new-password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
              />
            </div>

            <label>I am joining as</label>
            <div className="roles" style={{ gridTemplateColumns: '1fr' }}>
              <label className="role">
                <input
                  type="radio"
                  name="role"
                  value="Customer"
                  checked={role === 'Customer'}
                  onChange={() => setRole('Customer')}
                />
                <span>Pet owner / adopter</span>
              </label>
              <label className="role">
                <input
                  type="radio"
                  name="role"
                  value="Shelter"
                  checked={role === 'Shelter'}
                  onChange={() => setRole('Shelter')}
                />
                <span>Shelter / rescue</span>
              </label>
            </div>

            <button className="btn btn-primary" type="submit">
              Create account
            </button>
          </form>

          <p className="footnote">
            Already have an account?{' '}
            <Link to="/login" style={{ color: '#C7402F', fontWeight: 650 }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
