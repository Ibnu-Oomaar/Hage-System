import Artwork from '../art/Artwork.jsx'

/** The heading of a page. With `art` it becomes a banner with a drawing beside the words. */
export default function PageHeader({ title, description, actions, children, art }) {
  const words = (
    <div className="min-w-0 max-w-2xl">
      <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
      {description && <p className="mt-1.5 text-sm leading-6 text-muted sm:text-base">{description}</p>}
      {children}
    </div>
  )
  const buttons = actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>

  if (!art) {
    return (
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        {words}
        {buttons}
      </header>
    )
  }

  return (
    <header className="banner mb-6 flex items-stretch overflow-hidden rounded-3xl border border-line">
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-5 p-5 sm:p-7">
        {words}
        {buttons}
      </div>
      <div className="hidden w-64 shrink-0 items-center pr-5 md:flex lg:w-72" aria-hidden="true">
        <Artwork name={art} className="my-2" />
      </div>
    </header>
  )
}
