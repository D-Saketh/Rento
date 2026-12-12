import { ArrowLeft, Bike, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { createBooking } from '../api/bookings.js'
import { getApprovedBike } from '../api/bikes.js'
import { getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/authContext.js'

function getUtcToday() {
  return new Date().toISOString().slice(0, 10)
}

function getNextBookingDate(dateValue) {
  const date = new Date(`${dateValue}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + 1)
  return date.toISOString().slice(0, 10)
}

function BikeDetailPage() {
  const { bikeId } = useParams()
  const location = useLocation()
  const { user, isAuthenticated } = useAuth()
  const [result, setResult] = useState(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [booking, setBooking] = useState(null)
  const [bookingError, setBookingError] = useState('')
  const [isBooking, setIsBooking] = useState(false)
  const isLoading = result?.bikeId !== bikeId
  const bike = result?.bikeId === bikeId ? result.bike : null
  const error = result?.bikeId === bikeId ? result.error : ''

  async function handleBookingSubmit(event) {
    event.preventDefault()
    setBookingError('')
    setBooking(null)
    setIsBooking(true)

    try {
      const response = await createBooking({
        bike: bikeId,
        startDate,
        endDate
      })
      setBooking(response.booking)
    } catch (requestError) {
      setBookingError(getApiErrorMessage(requestError, 'Could not request this booking.'))
    } finally {
      setIsBooking(false)
    }
  }

  useEffect(() => {
    let active = true

    getApprovedBike(bikeId)
      .then((result) => {
        if (active) setResult({ bikeId, bike: result, error: '' })
      })
      .catch((requestError) => {
        if (active) {
          setResult({
            bikeId,
            bike: null,
            error: getApiErrorMessage(
            requestError,
            requestError.response?.status === 404 ? 'This bike is not available.' : 'Could not load this bike.'
            )
          })
        }
      })

    return () => {
      active = false
    }
  }, [bikeId])

  return (
    <section className="section">
      <div className="container">
        <Link className="text-link bike-back-link" to="/bikes">
          <ArrowLeft size={17} /> Back to bikes
        </Link>
        {isLoading && <p className="bike-feedback" role="status">Loading bike details…</p>}
        {!isLoading && error && (
          <div className="empty-state" role="alert">
            <Bike size={25} />
            <h2>Bike unavailable</h2>
            <p>{error}</p>
          </div>
        )}
        {!isLoading && bike && (
          <article className="bike-detail">
            <div className="bike-detail-image">
              {bike.imageUrl
                ? <img src={bike.imageUrl} alt={bike.name} />
                : <Bike className="bike-placeholder-icon" size={88} aria-hidden="true" />}
            </div>
            <div className="bike-detail-content">
              <span className="eyebrow"><Bike size={16} /> Available ride</span>
              <h1>{bike.name}</h1>
              <p className="bike-detail-brand">{bike.brand}</p>
              <div className="bike-meta"><MapPin size={16} /> {bike.location}</div>
              <p className="bike-detail-description">{bike.description}</p>
              <div className="bike-price">${bike.pricePerDay} <span>/ day</span></div>
              <section className="booking-request" aria-labelledby="booking-request-heading">
                <h2 id="booking-request-heading">Request this bike</h2>
                {!isAuthenticated && (
                  <p className="booking-note">
                    <Link to="/login" state={{ from: location }}>Log in</Link> as a customer to request a booking.
                  </p>
                )}
                {isAuthenticated && user.role !== 'customer' && (
                  <p className="booking-note">Booking requests are available to customer accounts.</p>
                )}
                {isAuthenticated && user.role === 'customer' && (
                  <form className="booking-form" onSubmit={handleBookingSubmit}>
                    {bookingError && <p className="form-message form-message-error" role="alert">{bookingError}</p>}
                    {booking && (
                      <p className="form-message form-message-success" role="status">
                        Booking requested. Total: ${booking.totalPrice.toFixed(2)} · Status: {booking.status}
                      </p>
                    )}
                    <div className="booking-date-fields">
                      <div className="form-field">
                        <label htmlFor="booking-start-date">Start date</label>
                        <input
                          id="booking-start-date"
                          name="startDate"
                          type="date"
                          min={getUtcToday()}
                          value={startDate}
                          onChange={(event) => {
                            setStartDate(event.target.value)
                            if (endDate && event.target.value >= endDate) setEndDate('')
                          }}
                          required
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor="booking-end-date">End date</label>
                        <input
                          id="booking-end-date"
                          name="endDate"
                          type="date"
                          min={getNextBookingDate(startDate || getUtcToday())}
                          value={endDate}
                          onChange={(event) => setEndDate(event.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <p className="booking-note">The final rental total is calculated by the server. Date availability is confirmed when your request is submitted.</p>
                    <button className="button button-primary" type="submit" disabled={isBooking}>
                      {isBooking ? 'Submitting request…' : 'Request booking'}
                    </button>
                  </form>
                )}
              </section>
            </div>
          </article>
        )}
      </div>
    </section>
  )
}

export default BikeDetailPage
