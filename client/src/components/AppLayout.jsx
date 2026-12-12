import { Bike, LogIn, LogOut, UserPlus } from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/authContext.js'

function AppLayout() {
  const { user, isLoading, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="site-shell">
      <header className="site-header">
        <nav className="navbar" aria-label="Main navigation">
          <NavLink className="brand" to="/" aria-label="Rento home">
            <span className="brand-mark">
              <Bike size={21} strokeWidth={2.5} />
            </span>
            <span>rento</span>
          </NavLink>

          <div className="nav-links">
            <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} end to="/">
              Home
            </NavLink>
            <NavLink className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to="/bikes">
              Explore bikes
            </NavLink>
          </div>

          <div className="nav-actions">
            {isLoading ? (
              <span className="nav-session-status" role="status">Checking session…</span>
            ) : user ? (
              <>
                <NavLink className="nav-link" to={user.role === 'admin' ? '/admin' : '/account'}>
                  {user.role === 'admin' ? 'Admin area' : 'My account'}
                </NavLink>
                <span className="nav-user">{user.name || user.email || user.role}</span>
                <button className="button button-outline" type="button" onClick={handleLogout}>
                  <LogOut size={17} />
                  <span>Log out</span>
                </button>
              </>
            ) : (
              <>
                <NavLink className="button button-quiet" to="/login">
                  <LogIn size={17} />
                  <span>Log in</span>
                </NavLink>
                <NavLink className="button button-primary" to="/register">
                  <UserPlus size={17} />
                  <span>Sign up</span>
                </NavLink>
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="page-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <span>© {new Date().getFullYear()} Rento</span>
        <span> · Ride somewhere new.</span>
      </footer>
    </div>
  )
}

export default AppLayout
