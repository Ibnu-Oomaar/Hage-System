export default function Card({ children, className = '', as: Element = 'div', ...rest }) {
  return (
    <Element className={`rounded-2xl border border-line bg-card p-5 ${className}`} {...rest}>
      {children}
    </Element>
  )
}

export function CardTitle({ children, action }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">{children}</h2>
      {action}
    </div>
  )
}
