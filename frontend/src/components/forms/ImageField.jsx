import { useId, useState } from 'react'
import { safeUrl } from '../../utils/format.js'
import Icon from '../common/Icon.jsx'
import { FieldFrame, WithIcon } from './Fields.jsx'

/*
 * HAGE stores pictures as web addresses, so this field takes a link and shows
 * what it points to before it is saved.
 */
export default function ImageField({ label, hint, error, required = false, shape = 'wide', value, onChange, maxLength }) {
  const id = useId()
  const url = safeUrl(value)
  const [result, setResult] = useState({ url: '', ok: false })
  const state = !url ? 'empty' : result.url !== url ? 'loading' : result.ok ? 'ok' : 'broken'
  const frame = { wide: 'aspect-[16/7] w-full', square: 'size-28', round: 'size-28 rounded-full' }[shape]

  const note = {
    empty: hint || 'Paste the address of a picture that is already online.',
    loading: 'Loading the picture…',
    ok: 'This picture will be shown with the record.',
    broken: 'No picture loaded from this address. Check that it opens an image directly.',
  }[state]

  return (
    <FieldFrame id={id} label={label} hint={note} error={error} required={required}>
      <div className={shape === 'wide' ? 'space-y-2' : 'flex items-center gap-4'}>
        <div
          className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-line bg-page text-muted ${frame}`}
        >
          {url && state !== 'broken' ? (
            <img
              src={url}
              alt=""
              referrerPolicy="no-referrer"
              className={`size-full ${shape === 'square' ? 'object-contain' : 'object-cover'}`}
              onLoad={() => setResult({ url, ok: true })}
              onError={() => setResult({ url, ok: false })}
            />
          ) : (
            <Icon name="image" size={26} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <WithIcon icon="link">
            <input
              id={id}
              className="field-control !pl-10"
              inputMode="url"
              placeholder="https://"
              value={value}
              maxLength={maxLength}
              aria-invalid={Boolean(error)}
              aria-describedby={`${id}-note`}
              onChange={(event) => onChange(event.target.value)}
            />
          </WithIcon>
        </div>
      </div>
    </FieldFrame>
  )
}
