import { useSelector } from 'react-redux'
import Button from '../common/Button.jsx'

/* Appears once something is chosen, so the comparison is one step away from any faculty list. */
export default function CompareBar() {
  const count = useSelector((state) => state.comparison.selected.faculties.length)
  if (!count) return null

  return (
    <div className="pointer-events-none sticky bottom-20 z-20 mt-6 flex justify-center sm:bottom-4">
      <div className="pointer-events-auto flex items-center gap-4 rounded-full border border-line bg-card py-2 pl-5 pr-2 shadow-lg">
        <p className="text-sm">
          {count} chosen{count < 2 ? ', add one more' : ''}
        </p>
        <Button to="/compare" size="sm" icon="compare">Compare now</Button>
      </div>
    </div>
  )
}
