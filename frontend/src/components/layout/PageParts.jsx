import { Link } from 'react-router-dom'

/* Building blocks shared by the public pages, so they read as one site. */

export function PillLink({ to, state, light = false, children }) {
  const look = light ? 'pill-light !text-ink hover:!border-primary' : 'pill-dark !text-white hover:brightness-125'
  return (
    <Link to={to} state={state} className={`mono-label inline-flex h-12 items-center rounded-full px-7 ${look}`}>
      {children}
    </Link>
  )
}

export function PageIntro({ label, title, children }) {
  return (
    <header className="mx-auto max-w-3xl px-4 pt-10 text-center sm:pt-16">
      <p className="mono-label">{label}</p>
      <h1 className="display mt-4 text-4xl sm:text-6xl">{title}</h1>
      {children && <p className="mx-auto mt-6 max-w-xl leading-7 text-muted">{children}</p>}
    </header>
  )
}

/** A titled part of a page. `name` is what the "Now" pill at the top shows while reading it. */
export function PageSection({ name, title, children, className = 'max-w-3xl' }) {
  return (
    <section data-section={name} className={`mx-auto w-full px-4 pt-20 ${className}`}>
      {title && <h2 className="display text-center text-3xl sm:text-4xl">{title}</h2>}
      {children}
    </section>
  )
}

export function PageEnd({ title, children }) {
  return (
    <section data-section="Your turn" className="mx-auto max-w-3xl px-4 pb-8 pt-24 text-center">
      <h2 className="display text-3xl sm:text-5xl">{title}</h2>
      <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>
    </section>
  )
}
