import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/authContext.js'

function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, isLoading, user } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <section className="page-hero" aria-live="polite">
        <div className="container">
          <p>Checking your account…</p>
        </div>
      </section>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Access restricted</span>
          <h1>This page isn’t available for your account.</h1>
          <p>Your current account role does not have permission to view this page.</p>
        </div>
      </section>
    )
  }

  return <Outlet />
}

export default ProtectedRoute
