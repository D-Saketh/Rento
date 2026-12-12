import { ArrowRight, BadgeCheck, CalendarDays, Compass, MapPin, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

const benefits = [
  {
    icon: <Compass size={22} />,
    title: 'Find your kind of ride',
    description: 'From easy city cruisers to weekend-ready rides, discover a bike that fits your plans.'
  },
  {
    icon: <ShieldCheck size={22} />,
    title: 'A smoother way to rent',
    description: 'Clear listings and a simple booking experience help you plan with confidence.'
  },
  {
    icon: <MapPin size={22} />,
    title: 'Explore at your pace',
    description: 'Pick a bike nearby and see your city, coast, or countryside from a fresh perspective.'
  }
]

function HomePage() {
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow"><Sparkles size={15} /> Your next ride starts here</span>
            <h1>Find your ride. <span>Feel the freedom.</span></h1>
            <p>
              Make more of every day with a bike that takes you where you want to go.
              Discover local rides and get out there.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" to="/bikes">
                Explore bikes <ArrowRight size={17} />
              </Link>
              <Link className="button button-outline" to="/register">
                Join Rento
              </Link>
            </div>
            <div className="hero-note">
              <BadgeCheck size={18} />
              <span>Good rides, made easy.</span>
            </div>
          </div>

          <div className="hero-visual" aria-label="Illustration of a green rental bicycle">
            <div className="visual-orbit" />
            <div className="visual-badge badge-top">
              <CalendarDays size={18} />
              <span>Your day, your way</span>
            </div>
            <svg className="bike-illustration" viewBox="0 0 560 390" role="img" aria-labelledby="bike-title">
              <title id="bike-title">A green city bicycle</title>
              <defs>
                <linearGradient id="frame" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0%" stopColor="#388b62" />
                  <stop offset="100%" stopColor="#1f6044" />
                </linearGradient>
              </defs>
              <ellipse cx="278" cy="331" rx="211" ry="16" fill="#263d2d" opacity=".08" />
              <circle cx="142" cy="257" r="91" fill="none" stroke="#25382d" strokeWidth="8" />
              <circle cx="420" cy="257" r="91" fill="none" stroke="#25382d" strokeWidth="8" />
              <circle cx="142" cy="257" r="5" fill="#25382d" />
              <circle cx="420" cy="257" r="5" fill="#25382d" />
              <circle cx="282" cy="257" r="11" fill="#d7a94c" stroke="#25382d" strokeWidth="5" />
              <path d="M142 257 222 132l60 125-140 0 110-83 99 0-51 83h120l-47-142" fill="none" stroke="url(#frame)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
              <path d="m210 132 21-9m-17 1 11 15m173-4 30-7" fill="none" stroke="#25382d" strokeWidth="9" strokeLinecap="round" />
              <path d="M349 111h67m-51-10 9 10m-134 18h-48" fill="none" stroke="#25382d" strokeWidth="10" strokeLinecap="round" />
              <path d="M254 111h15" stroke="#d7a94c" strokeWidth="9" strokeLinecap="round" />
              <path d="M384 106v-23h47v23" fill="none" stroke="#b17443" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M391 82h34" stroke="#b17443" strokeWidth="6" strokeLinecap="round" />
              <path d="M139 245h7m270 0h8M276 253h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".65" />
              <path d="M99 164c11-18 25-32 43-42m257 0c18 10 32 24 43 42" fill="none" stroke="#8dbb8b" strokeWidth="3" strokeLinecap="round" opacity=".7" />
            </svg>
            <div className="visual-badge badge-bottom">
              <MapPin size={18} />
              <span>Adventure is closer than you think</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">The Rento difference</span>
              <h2>More than a way to get there.</h2>
              <p>A little fresh air can change the whole day. We make it simple to find your next favorite ride.</p>
            </div>
            <Link className="text-link" to="/bikes">Find your bike <ArrowRight size={17} /></Link>
          </div>
          <div className="feature-grid">
            {benefits.map((benefit) => (
              <article className="feature-card" key={benefit.title}>
                <div className="feature-icon">{benefit.icon}</div>
                <h3>{benefit.title}</h3>
                <p>{benefit.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-panel">
            <div>
              <h2>Ready to take the scenic route?</h2>
              <p>Your next ride is waiting to be discovered.</p>
            </div>
            <Link className="button button-light" to="/bikes">Browse bikes <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>
    </>
  )
}

export default HomePage
