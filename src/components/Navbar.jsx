import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useIsAdmin } from '../lib/useIsAdmin';
import { brand } from '../data/brand';

export default function Navbar() {
  const { currentUser, loading, logout } = useAuth();
  const isAdmin = useIsAdmin(currentUser);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const linkClass = ({ isActive }) => (isActive ? 'active' : '');

  return (
    <nav className="navbar no-print">
      <div className="navbar__inner">
        <Link to="/" className="navbar__brand">
          <img className="navbar__logo-img" src={brand.projectMark} alt="" width="38" height="32" />
          <span className="navbar__titles">
            <span className="navbar__title">CREDIT MOOC</span>
            <span className="navbar__subtitle">Green &amp; Circular Economy Learning Platform</span>
          </span>
        </Link>

        <div className="navbar__links">
          <NavLink to="/about" className={linkClass}>
            About
          </NavLink>
          <NavLink to="/" state={{ scrollTo: 'pilots' }} className={linkClass} end>
            Pilots
          </NavLink>
          {currentUser && (
            <>
              <NavLink to="/dashboard" className={linkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/certificate" className={linkClass}>
                Certificate
              </NavLink>
              {isAdmin === true && (
                <NavLink to="/analytics" className={linkClass}>
                  Analytics
                </NavLink>
              )}
            </>
          )}
        </div>

        <div className="navbar__actions">
          {loading ? null : currentUser ? (
            <>
              <span className="navbar__user">
                {currentUser.displayName || currentUser.email}
              </span>
              <button className="btn btn--ghost btn--sm" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn--ghost btn--sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn--primary btn--sm">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
