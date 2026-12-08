import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePetHub } from '../context/PetHubContext';
import { BellIcon, CartIcon } from './Icons';

export default function InnerLayout({ activeNav, pageClass = '', title, children }) {
  const { user, cartCount, unreadCount } = usePetHub();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  useEffect(() => {
    setMenuOpen(false);
  }, [activeNav, pageClass]);

  return (
    <div className={`inner-page ${pageClass}`}>
      <div className="ambient"></div>
      <div className="grain"></div>

      <header className="nav">
        <div className="wrap">
          <div className="navinner glass">
            <Link className="brand" to="/">
              <img className="brand-logo" src="/logos/cat-paw-logo.png" alt="" aria-hidden="true" />
              PetHub
            </Link>
            <nav className={`navlinks${menuOpen ? ' mobile-open' : ''}`}>
              <Link to="/adopt" className={activeNav === 'adopt' ? 'on' : ''}>
                Adopt
              </Link>
              <Link to="/shop" className={activeNav === 'shop' ? 'on' : ''}>
                Shop
              </Link>
              <Link to="/vets" className={activeNav === 'vets' ? 'on' : ''}>
                Vets
              </Link>
              <Link to="/cocoa" className={activeNav === 'care' ? 'on' : ''}>
                Cocoa
              </Link>
              <Link to="/dashboard" className={activeNav === 'dash' ? 'on' : ''}>
                Dashboard
              </Link>
            </nav>
            <div className="navactions" id="navuser">
              <Link className="btn btn-ghost btn-sm cartbtn" to="/cart" aria-label="Cart">
                <CartIcon />
                {cartCount > 0 && (
                  <span
                    style={{
                      background: '#E24A36',
                      color: '#fff',
                      borderRadius: '999px',
                      fontSize: '10px',
                      padding: '1px 5px',
                      lineHeight: 1.4,
                    }}
                  >
                    {cartCount}
                  </span>
                )}
              </Link>
              {user ? (
                <>
                  <Link
                    className="btn btn-ghost btn-sm"
                    to="/notifications"
                    style={{ position: 'relative' }}
                    aria-label="Notifications"
                  >
                    <BellIcon />
                    {unreadCount > 0 && (
                      <span
                        style={{
                          background: '#E24A36',
                          color: '#fff',
                          borderRadius: '999px',
                          fontSize: '10px',
                          padding: '1px 5px',
                          lineHeight: 1.4,
                        }}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                  <Link className="avatar" to="/profile" title={user.name}>
                    {user.avatar ? (
                      <img src={user.avatar} alt="" />
                    ) : (
                      user.name.trim().charAt(0).toUpperCase()
                    )}
                  </Link>
                </>
              ) : (
                <>
                  <Link className="btn btn-ghost btn-sm" to="/login">
                    Sign in
                  </Link>
                  <Link className="btn btn-primary btn-sm" to="/register">
                    Join free
                  </Link>
                </>
              )}
            </div>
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
      </header>

      <main>{children}</main>
    </div>
  );
}
