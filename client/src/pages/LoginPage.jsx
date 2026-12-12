import { useState } from 'react'
import { Bike, CheckCircle2 } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/authContext.js'

function LoginPage() {
  const { login, authError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const registrationNotice = location.state?.registrationNotice

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    const credentials = {
      email: formData.get('email'),
      password: formData.get('password')
    }

    try {
      await login(credentials)
      const destination = location.state?.from?.pathname || '/'
      navigate(destination, { replace: true })
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Unable to log in. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-section">
      <aside className="auth-aside">
        <span className="eyebrow"><Bike size={16} /> Welcome back</span>
        <h1>Your next ride is closer than you think.</h1>
        <p>Sign in to pick up where you left off and keep planning the rides you love.</p>
        <div className="auth-points">
          <div className="auth-point"><CheckCircle2 size={18} /> Find a bike for your day</div>
          <div className="auth-point"><CheckCircle2 size={18} /> Make every trip your own</div>
        </div>
      </aside>
      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={handleSubmit}>
          <h2>Log in to Rento</h2>
          <p className="auth-form-intro">Welcome back. Enter your details below.</p>
          {registrationNotice && (
            <p className="form-message form-message-success" role="status">
              If your email address can be registered, you can continue by signing in.
            </p>
          )}
          {authError && <p className="form-message form-message-error" role="alert">{authError}</p>}
          {errorMessage && <p className="form-message form-message-error" role="alert">{errorMessage}</p>}
          <div className="form-field">
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          </div>
          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <input id="login-password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required />
          </div>
          <button className="button button-primary form-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Logging in…' : 'Log in'}
          </button>
          <p className="form-switch">New to Rento? <Link to="/register">Create an account</Link></p>
          <p className="form-terms">Your account is protected with secure sign-in.</p>
        </form>
      </div>
    </section>
  )
}

export default LoginPage
