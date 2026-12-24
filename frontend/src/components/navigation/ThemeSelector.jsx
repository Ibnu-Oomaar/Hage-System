import { useId } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { selectThemePreference, setThemePreference } from '../../redux/shared/themeSlice.js'
import Icon from '../common/Icon.jsx'

const OPTIONS = [
  { value: 'system', label: 'System', icon: 'monitor' },
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'dark', label: 'Dark', icon: 'moon' },
]

export default function ThemeSelector({ showLabels = false, className = '' }) {
  const dispatch = useDispatch()
  const preference = useSelector(selectThemePreference)
  const name = useId()

  return (
    <fieldset className={`inline-flex w-fit rounded-full border border-line bg-card p-0.5 ${className}`}>
      <legend className="sr-only">Colour theme</legend>
      {OPTIONS.map((option) => (
        <label
          key={option.value}
          title={`${option.label} theme`}
          className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium has-focus-visible:outline-2 has-focus-visible:outline-primary ${
            preference === option.value ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink'
          }`}
        >
          <input
            type="radio"
            className="sr-only"
            name={name}
            value={option.value}
            checked={preference === option.value}
            onChange={() => dispatch(setThemePreference(option.value))}
          />
          <Icon name={option.icon} size={15} />
          <span className={showLabels ? '' : 'sr-only'}>{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
