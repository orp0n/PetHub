import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { DB } from '../utils/db';

function resizeProfilePhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('The selected file is not a valid image.'));
      image.onload = () => {
        const size = 512;
        const scale = Math.min(1, size / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Could not process the selected photo.'));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, logout, wipeAll, refresh, toast } = usePetHub();
  const photoInputRef = useRef(null);

  const [name, setName] = useState(user.name || '');
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const [cur, setCur] = useState('');
  const [nw, setNw] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/auth/profile', { params: { email: user.email } })
      .then(async (res) => {
        if (!active) return;
        const u = res.data.user;
        setName(u.name || '');
        setEmail(u.email || '');
        setPhone(u.phone || '');
        setAddress(u.address || '');
        setAvatar(u.avatar || '');
        setProfileLoaded(true);
        DB.set('pethub_user', { ...user, avatar: u.avatar || '' });
        await refresh();
      })
      .catch((err) => {
        toast(getApiError(err, 'Could not load your profile details.'));
      });
    return () => {
      active = false;
    };
  }, [user.email]);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('Choose an image file.');
      return;
    }

    setPhotoBusy(true);
    try {
      const photo = await resizeProfilePhoto(file);
      const res = await api.put('/auth/profile', {
        currentEmail: user.email,
        name: name.trim(),
        email: user.email,
        phone: phone.trim(),
        address: address.trim(),
        avatar: photo,
      });
      if (res.data.user.avatar !== photo) {
        throw new Error('Restart the PetHub backend to finish updating your profile picture.');
      }
      setAvatar(res.data.user.avatar || '');
      DB.set('pethub_user', { ...user, avatar: res.data.user.avatar || '' });
      await refresh();
      toast('Profile picture updated');
    } catch (err) {
      toast(getApiError(err, err.message || 'Could not update your profile picture.'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleDeletePhoto = async () => {
    setPhotoBusy(true);
    try {
      const res = await api.put('/auth/profile', {
        currentEmail: user.email,
        name: name.trim(),
        email: user.email,
        phone: phone.trim(),
        address: address.trim(),
        avatar: null,
      });
      if (res.data.user.avatar !== '') {
        throw new Error('Restart the PetHub backend to finish removing your profile picture.');
      }
      setAvatar(res.data.user.avatar || '');
      DB.set('pethub_user', { ...user, avatar: res.data.user.avatar || '' });
      await refresh();
      toast('Profile picture removed');
    } catch (err) {
      toast(getApiError(err, 'Could not remove your profile picture.'));
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) {
      toast('Enter your full name.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      toast('That email does not look right.');
      return;
    }
    try {
      const res = await api.put('/auth/profile', {
        currentEmail: user.email,
        name: cleanName,
        email: cleanEmail,
        phone: phone.trim(),
        address: address.trim(),
      });
      const updated = res.data.user;
      DB.set('pethub_user', {
        ...user,
        name: updated.name,
        email: updated.email,
        avatar: updated.avatar || avatar,
      });
      await refresh();
      toast('Profile saved');
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/password', {
        email: user.email,
        currentPassword: cur,
        newPassword: nw,
      });
      setCur('');
      setNw('');
      toast('Password changed');
    } catch (err) {
      toast(getApiError(err));
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleWipe = async () => {
    if (!window.confirm('Clear your demo data on this device and log out?')) return;
    await wipeAll();
    navigate('/');
  };

  return (
    <InnerLayout activeNav="dash" pageClass="profile-page" title="Your profile | PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>Your profile</h1>
            <p>Details shelters and couriers use to reach you.</p>
          </div>
          <Link className="btn btn-ghost" to="/dashboard">
            Back to dashboard
          </Link>
        </div>

        <div className="pwrap">
          <aside className="who glass">
            <div className="big" id="big">
              {avatar ? (
                <img src={avatar} alt={`${user.name}'s profile`} />
              ) : (
                user.name.trim().charAt(0).toUpperCase()
              )}
            </div>
            <h2 id="wname">{user.name}</h2>
            <p id="wemail">{user.email}</p>
            <input
              ref={photoInputRef}
              className="profile-photo-input"
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              disabled={photoBusy}
              aria-label="Choose a profile picture"
            />
            <div className="profile-photo-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => photoInputRef.current?.click()}
                disabled={photoBusy || !profileLoaded}
              >
                {photoBusy ? 'Updating…' : avatar ? 'Change picture' : 'Add picture'}
              </button>
              {avatar && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleDeletePhoto}
                  disabled={photoBusy || !profileLoaded}
                >
                  Remove
                </button>
              )}
            </div>
            <div className="chips">
              <span className="chip" id="wrole">
                {user.role || 'Customer'}
              </span>
              <span className="chip grey">Verified email</span>
            </div>
            <hr className="hr" />
            <button
              type="button"
              className="btn btn-ghost btn-block"
              id="logout"
              onClick={handleLogout}
            >
              Log out
            </button>
          </aside>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <section className="pform glass">
              <h2>Account details</h2>
              <form id="profileForm" noValidate onSubmit={handleSaveProfile}>
                <label className="fld">Full name</label>
                <input
                  className="inp"
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <div className="row2">
                  <div>
                    <label className="fld">Email</label>
                    <input
                      className="inp"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="fld">Phone</label>
                    <input
                      className="inp"
                      name="phone"
                      placeholder="01XXXXXXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
                <label className="fld">Delivery address</label>
                <input
                  className="inp"
                  name="address"
                  placeholder="House, road, area, city"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
                <button className="btn btn-primary" type="submit">
                  Save changes
                </button>
              </form>
            </section>

            <section className="pform glass">
              <h2>Password</h2>
              <form id="passForm" noValidate onSubmit={handleChangePassword}>
                <div className="row2">
                  <div>
                    <label className="fld">Current password</label>
                    <input
                      className="inp"
                      id="cur"
                      type="password"
                      value={cur}
                      onChange={(e) => setCur(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="fld">New password</label>
                    <input
                      className="inp"
                      id="nw"
                      type="password"
                      value={nw}
                      onChange={(e) => setNw(e.target.value)}
                    />
                  </div>
                </div>
                <button className="btn btn-ghost" type="submit">
                  Change password
                </button>
              </form>

              <div className="danger" style={{ marginTop: 18 }}>
                <b style={{ fontSize: 13.5 }}>Demo data</b>
                <p className="tiny muted" style={{ margin: '6px 0 10px' }}>
                  Everything on this site is stored on the Express backend. Clearing it resets the
                  demo data and logs you out.
                </p>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  id="wipe"
                  onClick={handleWipe}
                >
                  Clear all data
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </InnerLayout>
  );
}
