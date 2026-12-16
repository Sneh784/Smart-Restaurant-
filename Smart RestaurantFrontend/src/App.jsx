import { useState } from 'react'
import Button from './components/common/Button.jsx'
import './App.css'

const navigation = [
  { label: 'Platform', href: '/features' },
  { label: 'Our plans', href: '/pricing' },
  { label: 'Guest experience', href: '/guest' },
  { label: 'Let’s talk', href: '/contact' },
]

const toolkit = [
  {
    number: '01 / FRONT OF HOUSE',
    title: 'A smoother service. A warmer welcome.',
    description: 'Know your floor at a glance. Keep tables turning and guests feeling right at home.',
    image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=85',
    alt: 'Beautifully plated dishes in a welcoming restaurant',
    href: '/floor-management',
  },
  {
    number: '02 / THE GUEST EXPERIENCE',
    title: 'From “that looks good” to “one more, please.”',
    description: 'Beautiful digital menus, effortless QR ordering, and a bill that splits without the maths.',
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=1000&q=85',
    alt: 'Fragrant biryani topped with fresh herbs',
    href: '/guest',
  },
  {
    number: '03 / BACK OF HOUSE',
    title: 'Less kitchen chaos. More chef’s kiss.',
    description: 'Every ticket in the right hands. Every dish out on time. That’s a kitchen in its happy place.',
    image: 'https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=1000&q=85',
    alt: 'Freshly baked pizza with vibrant tomato and basil',
    href: '/kds',
  },
]

function ArrowIcon({ diagonal = false }) {
  return (
    <svg
      aria-hidden="true"
      className={diagonal ? 'arrow-icon arrow-icon--diagonal' : 'arrow-icon'}
      viewBox="0 0 20 20"
      fill="none"
    >
      <path d={diagonal ? 'M5 15 15 5M6 5h9v9' : 'M3.5 10h12m-5-5 5 5-5 5'} />
    </svg>
  )
}

function LeafMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" fill="none">
      <path d="M23.7 5.2c-8.3.4-13.2 4.1-13.2 10.1 0 3.2 2 5.2 4.8 5.2 5.7 0 9.2-6.5 8.4-15.3Z" />
      <path d="M8.2 25.9c3.5-6.7 7.3-10.5 12.4-13.6M13.5 20.4l-.3-5.3" />
    </svg>
  )
}

function Brand({ href = '/', kitchen = false }) {
  return (
    <a className="brand" href={href} aria-label="Greenleaf home">
      <span className="brand__mark"><LeafMark /></span>
      <span>{kitchen ? 'GreenLeafKitchen' : <>greenleaf<span className="brand__period">.</span></>}</span>
    </a>
  )
}

function SiteHeader({ home = false }) {
  return (
    <>
      {home && (
        <div className="announcement-bar">
          <span>Fresh thinking for your restaurant. Meet your new operating system.</span>
          <a href="/dashboard">Explore the demo <ArrowIcon /></a>
        </div>
      )}
      <header className="site-header">
        <div className="site-header__inner">
          <Brand />
          <nav className="main-nav" aria-label="Website navigation">
            {navigation.map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
          </nav>
          <div className="header-actions">
            <a className="login-link" href="/login">Log in</a>
            <Button href="/register" className="header-cta">
              Get started <ArrowIcon />
            </Button>
          </div>
        </div>
      </header>
    </>
  )
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-width site-footer__inner">
        <Brand />
        <span>© 2026 GreenLeaf. A little more hospitality.</span>
        <div className="site-footer__links">
          <a href="/pricing">Plans</a>
          <a href="/contact">Contact</a>
          <a href="/dashboard">Dashboard</a>
        </div>
      </div>
    </footer>
  )
}

function HomePage() {
  const weeklySales = [37, 58, 42, 33, 54, 72, 61]

  return (
    <>
      <SiteHeader home />
      <main>
        <section className="hero page-width" id="home">
          <div className="hero-copy">
            <div className="eyebrow"><span />A fresh way to run your restaurant</div>
            <h1>Less<br />managing.<br />More <span className="highlight-word">magic.</span></h1>
            <p className="hero-description">
              Great food brings people together. We bring everything else together.
              Meet the all-in-one platform made for the joy of hospitality.
            </p>
            <div className="hero-actions">
              <Button href="/dashboard">Take a little tour <ArrowIcon /></Button>
              <Button href="/contact" variant="outline">Let’s talk</Button>
            </div>
            <div className="social-proof" aria-label="Rated five stars by restaurant teams">
              <div className="avatar-stack" aria-hidden="true">
                <span>AS</span><span>RP</span><span>NK</span><span>PM</span>
              </div>
              <div className="social-proof__copy">
                <div className="stars" aria-hidden="true">★★★★★</div>
                <span>For the people behind great food.</span>
              </div>
            </div>
          </div>

          <div className="hero-art" aria-label="A fresh bowl of vegetables">
            <div className="hero-art__backdrop" />
            <div className="hero-art__photo">
              <img
                src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1100&q=85"
                alt="A vibrant bowl of fresh seasonal vegetables and greens"
              />
            </div>
            <div className="success-card">
              <span className="success-card__check">✓</span>
              <span><strong>Order’s up!</strong><small>Good things, on time.</small></span>
            </div>
            <div className="sparkle" aria-hidden="true"><i /><i /><i /><i /></div>
            <div className="busy-badge">Made for<br />your kind<br />of busy.<span>↗</span></div>
            <div className="growth-card">
              <div className="growth-card__top">A little growth, daily. <ArrowIcon diagonal /></div>
              <div className="growth-card__amount">₹48,650 <span>↗ 12.8%</span></div>
              <div className="growth-chart" aria-hidden="true">
                {[30, 48, 37, 46, 63, 54, 68, 61].map((height, index) => (
                  <i key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
              <small>ILLUSTRATIVE RESTAURANT DATA</small>
            </div>
          </div>
        </section>

        <section className="restaurant-strip" aria-label="Restaurants we are made for">
          <p>FOR NEIGHBORHOOD FAVORITES &amp; THE NEXT BIG THING</p>
          <div className="restaurant-strip__names" aria-hidden="true">
            <span>the green fork</span><span>SPICE ROUTE</span><span>urban plate.</span>
            <span>café bloom</span><span>ROOTS &amp; CO.</span>
          </div>
        </section>

        <section className="toolkit-section" id="platform">
          <div className="page-width">
            <div className="toolkit-heading">
              <div>
                <p className="section-kicker">One platform. A happier restaurant.</p>
                <h2>Everything in sync.<br />Everyone in their element.</h2>
              </div>
              <a className="text-link" href="/features">Meet your new toolkit <ArrowIcon /></a>
            </div>
            <div className="toolkit-grid">
              {toolkit.map((item) => (
                <a className="toolkit-card" href={item.href} key={item.number}>
                  <article>
                    <div className="toolkit-card__copy">
                      <p className="toolkit-card__number">{item.number}</p>
                      <h3>{item.title}</h3>
                      <p className="toolkit-card__description">{item.description}</p>
                      <span className="toolkit-card__arrow" aria-hidden="true"><ArrowIcon diagonal /></span>
                    </div>
                    <img src={item.image} alt={item.alt} loading="lazy" />
                  </article>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="insights-section" id="insights">
          <div className="page-width insights-section__inner">
            <div className="insights-copy">
              <p className="section-kicker">GOOD INSTINCTS. GREAT INSIGHTS.</p>
              <h2>Your next big idea?<br />It’s in the numbers.</h2>
              <p>See what’s selling, spot your busiest hours, and find little ways to grow. Clear insights, without the spreadsheet headache.</p>
              <a className="text-link" href="/analytics">See the bigger picture <ArrowIcon /></a>
            </div>
            <div className="sales-card">
              <div className="sales-card__header">
                <div><h3>A good week, served fresh.</h3><span>Demo data</span></div>
              </div>
              <div className="sales-card__total">₹3,24,850 <span>+12.8% ↗</span></div>
              <div className="sales-chart" aria-label="Weekly sales chart">
                <div className="sales-chart__bars">
                  {weeklySales.map((height, index) => (
                    <div className="sales-chart__day" key={index}>
                      <span className="sales-chart__bar" style={{ height: `${height}%` }} />
                      <span className="sales-chart__label">{'MTWTFSS'[index]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="quote-section">
          <div className="quote-section__stars" aria-hidden="true">★★★★★</div>
          <blockquote>
            “A happier team. A calmer kitchen. More time for the people who walk through our door.
            That’s what good restaurant technology should feel like.”
          </blockquote>
          <p>Our philosophy at GreenLeaf</p>
        </section>

        <section className="final-cta page-width" id="contact">
          <p className="section-kicker">A FRESH START IS ON THE MENU</p>
          <h2>Let’s make room<br />for better things.</h2>
          <p>Your food. Your people. Your growth. All connected.</p>
          <Button href="/register">Find your fresh start <ArrowIcon /></Button>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}

function FeaturesPage() {
  return (
    <>
      <SiteHeader />
      <main className="marketing-page page-width">
        <section className="feature-page-hero">
          <div>
            <p className="section-kicker">A little less busywork. A lot more hospitality.</p>
            <h1>Run Your Restaurant Smarter. Serve Better. Grow Faster.</h1>
            <p>One connected operating system for your floor, kitchen, team and guests. Bring everything to the table with GreenLeaf.</p>
            <div className="hero-actions">
              <Button href="/dashboard">Explore live demo <ArrowIcon /></Button>
              <Button href="/guest" variant="outline">Guest experience</Button>
            </div>
            <small>Browser-based demo · No credit card required</small>
          </div>
          <img
            src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=85"
            alt="GreenLeaf restaurant atmosphere"
          />
        </section>
        <div className="restaurant-strip restaurant-strip--inner">
          <p>BUILT FOR THE PEOPLE BEHIND GREAT FOOD</p>
          <div className="restaurant-strip__names"><span>the green fork</span><span>SPICE ROUTE</span><span>urban plate.</span><span>café bloom</span></div>
        </div>
        <section className="feature-overview">
          {[
            ['Connected operations', 'From a guest’s first tap to the final receipt.', '/floor-management'],
            ['A calmer kitchen', 'Every ticket, every station, perfectly in sync.', '/kds'],
            ['Better decisions', 'Know what’s working. Grow with confidence.', '/analytics'],
          ].map(([title, description, href], index) => (
            <article className="feature-overview__card" key={title}>
              <span className="feature-overview__icon">{['↗', '✳', '◷'][index]}</span>
              <h2>{title}</h2>
              <p>{description}</p>
              <a href={href}>Explore feature <ArrowIcon /></a>
            </article>
          ))}
        </section>
        <section className="feature-bottom-cta">
          <h2>More hospitality. Less complexity.</h2>
          <Button href="/register">Start your restaurant demo <ArrowIcon /></Button>
        </section>
        <section className="faq-section">
          <details><summary>Does this demo process real payments?</summary><p>No. The GreenLeaf demo is for exploring the experience and does not process real payments.</p></details>
          <details><summary>Can I explore the full guest journey?</summary><p>Yes. Open the guest experience to explore the sample restaurant flow.</p></details>
          <details><summary>Is my demo data saved?</summary><p>No. This is sample data to help you explore the platform.</p></details>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}

function PricingPage() {
  const plans = [
    { name: 'Starter', price: '₹1,499', features: ['QR ordering', 'Live floor management', 'Kitchen display', 'Essential reports'] },
    { name: 'Growth', price: '₹3,999', features: ['QR ordering', 'Live floor management', 'Kitchen display', 'Multi-branch analytics'], featured: true },
    { name: 'Enterprise', price: 'Let’s talk', features: ['QR ordering', 'Live floor management', 'Kitchen display', 'Multi-branch analytics'] },
  ]

  return (
    <>
      <SiteHeader />
      <main className="marketing-page pricing-page page-width">
        <div className="page-heading">
          <p className="section-kicker">Room to grow</p>
          <h1>A plan for every kitchen.</h1>
          <p>Simple pricing. Room to grow.</p>
        </div>
        <div className="pricing-grid">
          {plans.map((plan) => (
            <article className={plan.featured ? 'pricing-card pricing-card--featured' : 'pricing-card'} key={plan.name}>
              {plan.featured && <span className="pricing-card__badge">Most popular</span>}
              <p className="pricing-card__name">{plan.name}</p>
              <h2>{plan.price}<small>{plan.price.startsWith('₹') ? '/month' : ''}</small></h2>
              <ul>{plan.features.map((feature) => <li key={feature}><span>✓</span>{feature}</li>)}</ul>
              <Button href={plan.name === 'Enterprise' ? '/contact' : '/register'} variant={plan.featured ? 'primary' : 'outline'}>
                Get started <ArrowIcon />
              </Button>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  )
}

function ContactPage() {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <>
      <SiteHeader />
      <main className="marketing-page contact-page page-width">
        <div className="page-heading">
          <p className="section-kicker">We’d love to hear from you</p>
          <h1>Let’s talk restaurants.</h1>
          <p>Tell us what you’re building.</p>
        </div>
        <form className="contact-form" onSubmit={handleSubmit}>
          <label htmlFor="contact-name">Name</label>
          <input id="contact-name" name="name" autoComplete="name" required />
          <label htmlFor="contact-email">Email</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required />
          <label htmlFor="contact-restaurant">Restaurant</label>
          <input id="contact-restaurant" name="restaurant" autoComplete="organization" required />
          <label htmlFor="contact-message">Message</label>
          <textarea id="contact-message" name="message" rows="4" placeholder="How can we help?" required />
          <Button type="submit">Send demo inquiry <ArrowIcon /></Button>
          {submitted && <p className="form-success" role="status">This demo form isn’t connected yet, so your inquiry hasn’t been sent.</p>}
        </form>
      </main>
      <SiteFooter />
    </>
  )
}

function GuestPage() {
  return (
    <div className="guest-demo">
      <header className="guest-demo__header">
        <Brand href="/guest" kitchen />
        <nav aria-label="Guest navigation">
          <a href="/guest/menu">Menu</a>
          <a href="/guest/order-tracking">My order</a>
          <a href="/guest/service">Service</a>
          <a href="/guest/cart">Cart</a>
          <a href="/guest/checkout">Bill</a>
        </nav>
      </header>
      <main className="guest-demo__main">
        <div className="guest-demo__meta"><span>Indiranagar · Table 1</span><a href="/dashboard">Manager demo ↗</a></div>
        <section className="guest-demo__hero">
          <img src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=85" alt="A warm restaurant interior" />
          <div className="guest-demo__copy">
            <span>Welcome to table 1</span>
            <h1>Good food.<br />Great company.</h1>
            <p>Make yourself at home. Your next favorite meal is a tap away.</p>
            <Button href="/guest/menu">Explore our menu <ArrowIcon /></Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

function AuthPage({ register = false }) {
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <>
      <SiteHeader />
      <main className="marketing-page auth-page page-width">
        <form className="auth-card" onSubmit={handleSubmit}>
          <p className="section-kicker">DEMO EXPERIENCE · NO REAL AUTHENTICATION</p>
          <h1>{register ? 'Grow with GreenLeaf.' : 'Welcome back.'}</h1>
          {register && (
            <>
              <label htmlFor="restaurant-name">Restaurant name</label>
              <input id="restaurant-name" name="restaurant" required />
              <label htmlFor="owner-name">Owner name</label>
              <input id="owner-name" name="owner" autoComplete="name" required />
            </>
          )}
          <label htmlFor="auth-email">Email</label>
          <input id="auth-email" name="email" type="email" autoComplete="email" required />
          {register && (
            <>
              <label htmlFor="auth-phone">Phone</label>
              <input id="auth-phone" name="phone" type="tel" autoComplete="tel" required />
            </>
          )}
          <label htmlFor="auth-password">Password</label>
          <input id="auth-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} required />
          {register && (
            <>
              <label htmlFor="confirm-password">Confirm password</label>
              <input id="confirm-password" name="confirm-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required />
            </>
          )}
          <label className="checkbox-label"><input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />Show password</label>
          {register && <label className="checkbox-label"><input type="checkbox" required />I accept the demo terms of use</label>}
          <Button type="submit">{register ? 'Create demo account' : 'Enter demo workspace'} <ArrowIcon /></Button>
          {submitted && <p className="form-success" role="status">This demo doesn’t use real authentication, so your details were not submitted.</p>}
          <div className="auth-card__links">
            <a href="/forgot-password">Forgot password?</a>
            <a href={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</a>
          </div>
        </form>
      </main>
      <SiteFooter />
    </>
  )
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'

  if (path === '/features') return <FeaturesPage />
  if (path === '/pricing') return <PricingPage />
  if (path === '/contact') return <ContactPage />
  if (path === '/guest' || path === '/guest/') return <GuestPage />
  if (path === '/login') return <AuthPage />
  if (path === '/register') return <AuthPage register />
  return <HomePage />
}

export default App
