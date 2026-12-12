import { useState } from 'react'
import { Bike, CheckCircle2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/authContext.js'

function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    const details = {
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password')
    }

    try {
      await register(details)
      navigate('/login', {
        replace: true,
        state: { registrationNotice: true }
      })
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Unable to create your account. Please try again.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-section">
      <aside className="auth-aside">
        <span className="eyebrow"><Bike size={16} /> Come ride with us</span>
        <h1>Make room for a little more adventure.</h1>
        <p>Create your Rento account and get ready to find a ride that fits the way you want to explore.</p>
        <div className="auth-points">
          <div className="auth-point"><CheckCircle2 size={18} /> Discover local bikes</div>
          <div className="auth-point"><CheckCircle2 size={18} /> Plan your next outing</div>
        </div>
      </aside>
      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={handleSubmit}>
          <h2>Create your account</h2>
          <p className="auth-form-intro">A few details and you’re on your way.</p>
          {errorMessage && <p className="form-message form-message-error" role="alert">{errorMessage}</p>}
          <div className="form-field">
            <label htmlFor="register-name">Full name</label>
            <input id="register-name" name="name" type="text" autoComplete="name" placeholder="Your name" required />
          </div>
          <div className="form-field">
            <label htmlFor="register-email">Email address</label>
            <input id="register-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          </div>
          <div className="form-field">
            <label htmlFor="register-password">Password</label>
            <input id="register-password" name="password" type="password" autoComplete="new-password" placeholder="Create a password" minLength="8" required />
            <span className="form-hint">Use at least 8 characters.</span>
          </div>
          <button className="button button-primary form-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>
          <p className="form-switch">Already have an account? <Link to="/login">Log in</Link></p>
          <p className="form-terms">Registration creates a customer account. Sign in after your account is created.</p>
        </form>
      </div>
    </section>
  )
}

export default RegisterPage
