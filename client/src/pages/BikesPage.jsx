import { ArrowRight, Bike, MapPin } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listApprovedBikes } from '../api/bikes.js'
import { getApiErrorMessage } from '../api/client.js'

function BikesPage() {
  const [bikes, setBikes] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    listApprovedBikes()
      .then((results) => {
        if (active) setBikes(results)
      })
      .catch((requestError) => {
        if (active) setError(getApiErrorMessage(requestError, 'Could not load bikes.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow"><Bike size={16} /> Find your next ride</span>
          <h1>Good bikes. Great days.</h1>
          <p>Browse available rides and find one that suits your kind of adventure.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 36 }}>
        <div className="container">
          <div className="bike-toolbar">
            <span className="bike-results-note">
              {isLoading ? 'Loading available rides…' : `${bikes.length} rides to explore`}
            </span>
          </div>

          {error && <div className="form-message form-message-error" role="alert">{error}</div>}
          {isLoading && <p className="bike-feedback" role="status">Loading bikes…</p>}
          {!isLoading && !error && bikes.length === 0 && (
            <div className="empty-state">
              <Bike size={25} />
              <h3>No rides available yet</h3>
              <p>Check back soon to find a bike for your next adventure.</p>
            </div>
          )}

          {!isLoading && !error && bikes.length > 0 && (
            <div className="bike-grid">
              {bikes.map((bike) => (
                <article className="bike-card" key={bike.id}>
                  <div className="bike-card-image">
                    {bike.imageUrl
                      ? <img src={bike.imageUrl} alt={bike.name} loading="lazy" />
                      : <Bike className="bike-placeholder-icon" size={64} aria-hidden="true" />}
                  </div>
                  <div className="bike-card-body">
                    <div className="bike-card-title">
                      <h3>{bike.name}</h3>
                    </div>
                    <div className="bike-meta"><MapPin size={15} /> {bike.location}</div>
                    <div className="bike-card-bottom">
                      <div className="bike-price">${bike.pricePerDay} <span>/ day</span></div>
                      <Link className="button button-outline" to={`/bikes/${encodeURIComponent(bike.id)}`}>
                        View ride <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}

export default BikesPage
