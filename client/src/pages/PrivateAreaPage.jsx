import { useEffect, useState } from 'react'
import { Bike, MapPin, Pencil } from 'lucide-react'
import {
  approveBike,
  createBike,
  getApprovedBike,
  listMyBikes,
  listPendingBikes,
  rejectBike,
  updateBike
} from '../api/bikes.js'
import {
  approveBooking,
  cancelBooking,
  completeBooking,
  listAllBookings,
  listMyBookings,
  rejectBooking
} from '../api/bookings.js'
import { getApiErrorMessage } from '../api/client.js'

const emptyBikeForm = {
  name: '',
  brand: '',
  description: '',
  pricePerDay: '',
  location: '',
  imageUrl: ''
}

function CustomerBikeManagement() {
  const [bikes, setBikes] = useState([])
  const [bookings, setBookings] = useState([])
  const [form, setForm] = useState(emptyBikeForm)
  const [editingBikeId, setEditingBikeId] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [areBookingsLoading, setAreBookingsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [cancellingBookingId, setCancellingBookingId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [bookingsError, setBookingsError] = useState('')
  const [bookingsSuccess, setBookingsSuccess] = useState('')

  useEffect(() => {
    let active = true

    listMyBikes()
      .then((results) => {
        if (active) setBikes(results)
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Could not load your bikes.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    let isLoadingBookings = false
    let hasLoadedBookings = false
    let refreshAfterCurrentLoad = false

    async function loadBookings() {
      if (isLoadingBookings) {
        refreshAfterCurrentLoad = true
        return
      }
      isLoadingBookings = true
      if (!hasLoadedBookings) setAreBookingsLoading(true)
      setBookingsError('')

      try {
        const myBookings = await listMyBookings()
        const bookingsWithBikes = await Promise.all(myBookings.map(async (booking) => {
          try {
            const bike = await getApprovedBike(booking.bike)
            return { ...booking, bikeDetails: bike }
          } catch (requestError) {
            return {
              ...booking,
              bikeDetails: null,
              bikeDetailsError: requestError.response?.status === 404
                ? 'This bike is no longer available in public listings.'
                : getApiErrorMessage(requestError, 'Bike details could not be loaded.')
            }
          }
        }))

        if (active) {
          setBookings(bookingsWithBikes)
          hasLoadedBookings = true
        }
      } catch (requestError) {
        if (active) {
          setBookingsError(getApiErrorMessage(requestError, 'Could not load your bookings.'))
        }
      } finally {
        isLoadingBookings = false
        if (active) setAreBookingsLoading(false)
        const shouldRefresh = active
          && refreshAfterCurrentLoad
          && document.visibilityState === 'visible'
        refreshAfterCurrentLoad = false
        if (shouldRefresh) void loadBookings()
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        loadBookings()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    loadBookings()

    return () => {
      active = false
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  function startEditing(bike) {
    setEditingBikeId(bike.id)
    setForm({
      name: bike.name,
      brand: bike.brand,
      description: bike.description,
      pricePerDay: String(bike.pricePerDay),
      location: bike.location,
      imageUrl: bike.imageUrl || ''
    })
    setError('')
    setSuccess('')
  }

  function cancelEditing() {
    setEditingBikeId('')
    setForm(emptyBikeForm)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setIsSaving(true)

    const details = {
      ...form,
      pricePerDay: Number(form.pricePerDay)
    }

    try {
      if (editingBikeId) {
        const result = await updateBike(editingBikeId, details)
        setBikes((currentBikes) => currentBikes.map((bike) =>
          bike.id === editingBikeId ? result.bike : bike
        ))
        setSuccess('Bike updated. It is pending admin review.')
      } else {
        const result = await createBike(details)
        setBikes((currentBikes) => [result.bike, ...currentBikes])
        setSuccess('Bike submitted. It is pending admin review.')
      }

      cancelEditing()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not save your bike.'))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleCancelBooking(bookingId) {
    setBookingsError('')
    setBookingsSuccess('')
    setCancellingBookingId(bookingId)

    try {
      const result = await cancelBooking(bookingId)
      setBookings((currentBookings) => currentBookings.map((booking) =>
        booking.id === bookingId ? { ...booking, status: result.booking.status } : booking
      ))
      setBookingsSuccess(result.message || 'Booking cancelled successfully.')
    } catch (requestError) {
      setBookingsError(getApiErrorMessage(requestError, 'Could not cancel this booking.'))
    } finally {
      setCancellingBookingId('')
    }
  }

  return (
    <section className="account-section">
      <div className="container">
        <div className="page-hero account-heading">
          <span className="eyebrow">Customer account</span>
          <h1>Your bikes</h1>
          <p>Submit a bike to share, or update one you already manage.</p>
        </div>

        <div className="account-content">
          <form className="auth-form bike-management-form" onSubmit={handleSubmit}>
            <h2>{editingBikeId ? 'Edit your bike' : 'Submit a bike'}</h2>
            <p className="auth-form-intro">Submitted bikes are reviewed before appearing publicly.</p>
            {error && <p className="form-message form-message-error" role="alert">{error}</p>}
            {success && <p className="form-message form-message-success" role="status">{success}</p>}
            {[
              ['name', 'Bike name', 'text'],
              ['brand', 'Brand', 'text'],
              ['description', 'Description', 'textarea'],
              ['pricePerDay', 'Price per day', 'number'],
              ['location', 'Location', 'text'],
              ['imageUrl', 'Image URL (optional)', 'url']
            ].map(([field, label, type]) => (
              <div className="form-field" key={field}>
                <label htmlFor={`bike-${field}`}>{label}</label>
                {type === 'textarea' ? (
                  <textarea
                    className="form-textarea"
                    id={`bike-${field}`}
                    name={field}
                    value={form[field]}
                    onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
                    required
                  />
                ) : (
                  <input
                    id={`bike-${field}`}
                    name={field}
                    type={type}
                    min={type === 'number' ? '0.01' : undefined}
                    step={type === 'number' ? '0.01' : undefined}
                    value={form[field]}
                    onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
                    required={field !== 'imageUrl'}
                  />
                )}
              </div>
            ))}
            <div className="bike-form-actions">
              <button className="button button-primary" type="submit" disabled={isSaving}>
                {isSaving ? 'Saving…' : editingBikeId ? 'Save changes' : 'Submit bike'}
              </button>
              {editingBikeId && (
                <button className="button button-outline" type="button" onClick={cancelEditing} disabled={isSaving}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          <section className="owned-bikes" aria-labelledby="owned-bikes-heading">
            <h2 id="owned-bikes-heading">Your submissions</h2>
            {isLoading && <p className="bike-feedback" role="status">Loading your bikes…</p>}
            {!isLoading && !error && bikes.length === 0 && (
              <div className="empty-state">
                <Bike size={25} />
                <h3>No bikes submitted</h3>
                <p>Your submitted bikes will appear here.</p>
              </div>
            )}
            {!isLoading && bikes.length > 0 && (
              <div className="owned-bike-list">
                {bikes.map((bike) => (
                  <article className="owned-bike-card" key={bike.id}>
                    <div className="owned-bike-heading">
                      <div>
                        <h3>{bike.name}</h3>
                        <p>{bike.brand} · ${bike.pricePerDay} / day</p>
                      </div>
                      <span className={`bike-status bike-status-${bike.status}`}>{bike.status}</span>
                    </div>
                    <p className="bike-meta"><MapPin size={15} /> {bike.location}</p>
                    <button className="button button-outline" type="button" onClick={() => startEditing(bike)}>
                      <Pencil size={15} /> Edit bike
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="booking-history" aria-labelledby="booking-history-heading">
          <h2 id="booking-history-heading">Your bookings</h2>
          {bookingsError && <p className="form-message form-message-error" role="alert">{bookingsError}</p>}
          {bookingsSuccess && <p className="form-message form-message-success" role="status">{bookingsSuccess}</p>}
          {areBookingsLoading && <p className="bike-feedback" role="status">Loading your bookings…</p>}
          {!areBookingsLoading && !bookingsError && bookings.length === 0 && (
            <div className="empty-state">
              <Bike size={25} />
              <h3>No bookings yet</h3>
              <p>Your booking requests will appear here.</p>
            </div>
          )}
          {!areBookingsLoading && bookings.length > 0 && (
            <div className="owned-bike-list">
              {bookings.map((booking) => (
                <article className="owned-bike-card" key={booking.id}>
                  <div className="owned-bike-heading">
                    <div>
                      <h3>{booking.bikeDetails?.name || 'Bike details unavailable'}</h3>
                      {booking.bikeDetails && <p>{booking.bikeDetails.brand} · {booking.bikeDetails.location}</p>}
                    </div>
                    <span className={`bike-status bike-status-${booking.status}`}>{booking.status}</span>
                  </div>
                  <dl className="booking-summary">
                    <div><dt>Dates</dt><dd>{booking.startDate} – {booking.endDate}</dd></div>
                    <div><dt>Total</dt><dd>${booking.totalPrice.toFixed(2)}</dd></div>
                  </dl>
                  {!booking.bikeDetails && (
                    <p className="booking-note">{booking.bikeDetailsError}</p>
                  )}
                  {['pending', 'approved'].includes(booking.status) && (
                    <button
                      className="button button-outline"
                      type="button"
                      onClick={() => handleCancelBooking(booking.id)}
                      disabled={Boolean(cancellingBookingId)}
                    >
                      {cancellingBookingId === booking.id ? 'Cancelling…' : 'Cancel booking'}
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}

function AdminBikeReview() {
  const [bikes, setBikes] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [busyBikeId, setBusyBikeId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function refreshPendingBikes() {
    const pendingBikes = await listPendingBikes()
    setBikes(pendingBikes)
  }

  useEffect(() => {
    let active = true

    listPendingBikes()
      .then((results) => {
        if (active) setBikes(results)
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Could not load pending bikes.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function handleReview(bikeId, action) {
    setBusyBikeId(bikeId)
    setError('')
    setSuccess('')

    try {
      const result = action === 'approve'
        ? await approveBike(bikeId)
        : await rejectBike(bikeId)
      const actionLabel = action === 'approve' ? 'approved' : 'rejected'
      setSuccess(result.message || `Bike ${actionLabel} successfully.`)

      try {
        await refreshPendingBikes()
      } catch (refreshError) {
        setError(getApiErrorMessage(refreshError, 'The decision was saved, but the pending list could not be refreshed.'))
      }
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, `Could not ${action} this bike.`))
    } finally {
      setBusyBikeId('')
    }
  }

  return (
    <section className="account-section">
      <div className="container">
        <div className="page-hero account-heading">
          <span className="eyebrow">Administrator</span>
          <h1>Admin dashboard</h1>
          <p>Review submitted bikes and manage rental bookings.</p>
        </div>
        <section className="owned-bikes" aria-labelledby="pending-bikes-heading">
          <h2 id="pending-bikes-heading">Pending bike submissions</h2>
          {error && <p className="form-message form-message-error" role="alert">{error}</p>}
          {success && <p className="form-message form-message-success" role="status">{success}</p>}
          {isLoading && <p className="bike-feedback" role="status">Loading pending bikes…</p>}
          {!isLoading && !error && bikes.length === 0 && (
            <div className="empty-state">
              <Bike size={25} />
              <h3>No bikes need review</h3>
              <p>New submissions will appear here.</p>
            </div>
          )}
          {!isLoading && bikes.length > 0 && (
            <div className="owned-bike-list">
              {bikes.map((bike) => (
                <article className="owned-bike-card" key={bike.id}>
                  <div className="admin-bike-card">
                    <div className="admin-bike-image">
                      {bike.imageUrl
                        ? <img src={bike.imageUrl} alt={bike.name} loading="lazy" />
                        : <Bike className="bike-placeholder-icon" size={48} aria-hidden="true" />}
                    </div>
                    <div className="admin-bike-content">
                      <div className="owned-bike-heading">
                        <div>
                          <h3>{bike.name}</h3>
                          <p>{bike.brand} · ${bike.pricePerDay} / day</p>
                        </div>
                        <span className="bike-status bike-status-pending">Pending</span>
                      </div>
                      <p className="bike-meta"><MapPin size={15} /> {bike.location}</p>
                      <p className="admin-bike-description">{bike.description}</p>
                      <p className="form-hint">Submitted by owner {bike.owner}</p>
                      <div className="bike-form-actions">
                        <button
                          className="button button-primary"
                          type="button"
                          onClick={() => handleReview(bike.id, 'approve')}
                          disabled={Boolean(busyBikeId)}
                        >
                          {busyBikeId === bike.id ? 'Saving…' : 'Approve'}
                        </button>
                        <button
                          className="button button-outline"
                          type="button"
                          onClick={() => handleReview(bike.id, 'reject')}
                          disabled={Boolean(busyBikeId)}
                        >
                          {busyBikeId === bike.id ? 'Saving…' : 'Reject'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        <AdminBookingManagement />
      </div>
    </section>
  )
}

function AdminBookingManagement() {
  const [bookings, setBookings] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [busyBookingId, setBusyBookingId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true

    async function loadBookings() {
      try {
        const allBookings = await listAllBookings()
        const bookingsWithBikes = await Promise.all(allBookings.map(async (booking) => {
          try {
            return { ...booking, bikeDetails: await getApprovedBike(booking.bike) }
          } catch (requestError) {
            return {
              ...booking,
              bikeDetails: null,
              bikeDetailsError: requestError.response?.status === 404
                ? 'This bike is no longer available in public listings.'
                : getApiErrorMessage(requestError, 'Bike details could not be loaded.')
            }
          }
        }))

        if (active) setBookings(bookingsWithBikes)
      } catch (requestError) {
        if (active) setError(getApiErrorMessage(requestError, 'Could not load bookings.'))
      } finally {
        if (active) setIsLoading(false)
      }
    }

    loadBookings()

    return () => {
      active = false
    }
  }, [])

  async function handleBookingAction(booking, action) {
    setBusyBookingId(booking.id)
    setError('')
    setSuccess('')

    const actions = {
      approve: approveBooking,
      reject: rejectBooking,
      complete: completeBooking
    }

    try {
      const result = await actions[action](booking.id)
      setBookings((currentBookings) => currentBookings.map((item) =>
        item.id === booking.id ? { ...item, status: result.booking.status } : item
      ))
      setSuccess(result.message || `Booking ${result.booking.status} successfully.`)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, `Could not ${action} this booking.`))
    } finally {
      setBusyBookingId('')
    }
  }

  return (
    <section className="booking-history admin-booking-management" aria-labelledby="admin-bookings-heading">
      <h2 id="admin-bookings-heading">Rental bookings</h2>
      {error && <p className="form-message form-message-error" role="alert">{error}</p>}
      {success && <p className="form-message form-message-success" role="status">{success}</p>}
      {isLoading && <p className="bike-feedback" role="status">Loading bookings…</p>}
      {!isLoading && !error && bookings.length === 0 && (
        <div className="empty-state">
          <Bike size={25} />
          <h3>No bookings yet</h3>
          <p>Customer booking requests will appear here.</p>
        </div>
      )}
      {!isLoading && bookings.length > 0 && (
        <div className="owned-bike-list">
          {bookings.map((booking) => (
            <article className="owned-bike-card" key={booking.id}>
              <div className="owned-bike-heading">
                <div>
                  <h3>{booking.bikeDetails?.name || 'Bike details unavailable'}</h3>
                  {booking.bikeDetails && <p>{booking.bikeDetails.brand} · {booking.bikeDetails.location}</p>}
                </div>
                <span className={`bike-status bike-status-${booking.status}`}>{booking.status}</span>
              </div>
              <dl className="booking-summary">
                <div><dt>Dates</dt><dd>{booking.startDate} – {booking.endDate}</dd></div>
                <div><dt>Total</dt><dd>${booking.totalPrice.toFixed(2)}</dd></div>
                <div><dt>Customer</dt><dd className="booking-reference">{booking.customer}</dd></div>
              </dl>
              {!booking.bikeDetails && (
                <p className="booking-note">{booking.bikeDetailsError}</p>
              )}
              {booking.status === 'pending' && (
                <div className="bike-form-actions">
                  <button
                    className="button button-primary"
                    type="button"
                    onClick={() => handleBookingAction(booking, 'approve')}
                    disabled={Boolean(busyBookingId)}
                  >
                    {busyBookingId === booking.id ? 'Saving…' : 'Approve'}
                  </button>
                  <button
                    className="button button-outline"
                    type="button"
                    onClick={() => handleBookingAction(booking, 'reject')}
                    disabled={Boolean(busyBookingId)}
                  >
                    {busyBookingId === booking.id ? 'Saving…' : 'Reject'}
                  </button>
                </div>
              )}
              {booking.status === 'approved' && (
                <button
                  className="button button-outline"
                  type="button"
                  onClick={() => handleBookingAction(booking, 'complete')}
                  disabled={Boolean(busyBookingId)}
                >
                  {busyBookingId === booking.id ? 'Saving…' : 'Mark completed'}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function PrivateAreaPage({ audience }) {
  const isAdmin = audience === 'admin'

  if (isAdmin) return <AdminBikeReview />
  return <CustomerBikeManagement />

}

export default PrivateAreaPage
