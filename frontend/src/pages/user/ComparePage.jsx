import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import Card, { CardTitle } from '../../components/common/Card.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import RichText from '../../components/common/RichText.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { Alert, EmptyState, ErrorState } from '../../components/feedback/States.jsx'
import { useCareerPaths } from '../../hooks/useCareerPaths.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import {
  COMPARE_LIMIT,
  clearComparison,
  loadCandidates,
  runComparison,
  setCompareMode,
  toggleComparison,
} from '../../redux/user/facultyComparisonSlice.js'
import { locationText, safeUrl } from '../../utils/format.js'

const unique = (records) => [...new Map(records.filter(Boolean).map((item) => [item.id, item])).values()]

/* Each mode: which records can be picked and which fields are set side by side. */
const MODES = {
  faculties: {
    label: 'Faculties',
    one: 'faculty',
    options: (faculties) => faculties,
    hint: (item) => item.university?.name || item.department?.name,
    rows: [
      ['Department', (item) => item.department?.name],
      ['University', (item) => item.university?.name],
      ['City', (item) => item.university?.location?.city],
      ['University ranking', (item) => item.university?.ranking?.somaliland && `Number ${item.university.ranking.somaliland} in Somaliland`],
      ['University website', (item) => safeUrl(item.university?.website)],
      ['Description', (item) => item.description],
      ['Career paths', (item) => item.careers],
      ['Skills those careers ask for', (item) => item.skills],
    ],
  },
  departments: {
    label: 'Departments',
    one: 'department',
    options: (faculties) => unique(faculties.map((item) => item.department && { ...item.department, university: item.university })),
    hint: (item) => item.university?.name,
    rows: [
      ['University', (item) => item.university?.name],
      ['City', (item) => item.university?.location?.city],
      ['Description', (item) => item.description],
    ],
  },
  universities: {
    label: 'Universities',
    one: 'university',
    options: (faculties) => unique(faculties.map((item) => item.university)),
    hint: (item) => locationText(item.location),
    rows: [
      ['Location', (item) => locationText(item.location)],
      ['Ranking', (item) => item.ranking?.somaliland && `Number ${item.ranking.somaliland} in Somaliland`],
      ['Website', (item) => safeUrl(item.website)],
    ],
  },
}

/* Careers and their skills come from the career-path records linked to each faculty. */
function withCareers(item, paths) {
  if (!paths?.length) return item
  return {
    ...item,
    careers: paths.map((path) => path.title).join(', '),
    skills: [...new Set(paths.flatMap((path) => path.requiredSkills || []))].join(', '),
  }
}

function Table({ rows, items }) {
  // A row is left out when none of the chosen records has a value for it.
  const filled = rows.filter(([, value]) => items.some((item) => value(item)))
  return (
    <div className="overflow-x-auto rounded-2xl border border-line">
      <table className="w-full min-w-[36rem] table-fixed border-collapse text-left text-sm">
        <thead className="bg-card">
          <tr>
            <th scope="col" className="w-36 p-3"><span className="sr-only">Detail</span></th>
            {items.map((item) => (
              <th key={item.id} scope="col" className="p-3 align-top font-display text-base font-semibold">{item.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filled.map(([label, value]) => (
            <tr key={label} className="border-t border-line">
              <th scope="row" className="p-3 align-top font-medium text-muted">{label}</th>
              {items.map((item) => {
                const content = value(item)
                return (
                  <td key={item.id} className="break-words p-3 align-top leading-6">
                    {!content ? (
                      <span className="text-muted">Not recorded</span>
                    ) : String(content).startsWith('http') ? (
                      <a href={content} target="_blank" rel="noreferrer" className="text-primary underline">{new URL(content).hostname}</a>
                    ) : (
                      content
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function ComparePage() {
  useDocumentTitle('Compare')
  const dispatch = useDispatch()
  const { mode, selected, candidates, candidatesStatus, candidatesError, results } = useSelector((state) => state.comparison)
  const config = MODES[mode]
  const options = config.options(candidates)
  const chosen = options.filter((item) => selected[mode].includes(item.id))
  const ids = chosen.map((item) => item.id)
  const result = results[mode]?.key === ids.join() ? results[mode] : null
  const careers = useCareerPaths(mode === 'faculties' ? ids : [])

  const load = useCallback(() => {
    dispatch(loadCandidates())
  }, [dispatch])
  useEffect(load, [load])

  return (
    <>
      <PageHeader
        art="compare"
        title="Compare"
        description={`Choose two to ${COMPARE_LIMIT} and see them side by side. You can pick from faculties you saved or were recommended.`}
      />

      <div role="group" aria-label="What to compare" className="mb-5 inline-flex rounded-full border border-line bg-card p-1">
        {Object.entries(MODES).map(([key, item]) => (
          <button
            key={key}
            type="button"
            aria-pressed={mode === key}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${mode === key ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink'}`}
            onClick={() => dispatch(setCompareMode(key))}
          >
            {item.label}
          </button>
        ))}
      </div>

      {candidatesStatus === 'failed' ? (
        <ErrorState error={candidatesError} onRetry={load} />
      ) : candidatesStatus !== 'succeeded' ? (
        <LoadingBlock />
      ) : options.length < 2 ? (
        <EmptyState
          icon="compare"
          title={`You need at least two ${config.label.toLowerCase()} to compare`}
          actions={<><Button to="/recommendations">See recommendations</Button><Button to="/saved-faculties" variant="secondary">Saved faculties</Button></>}
        >
          Save faculties or ask for recommendations. They will appear here to choose from.
        </EmptyState>
      ) : (
        <>
          <Card className="mb-5">
            <fieldset>
              <legend className="mb-3 flex w-full flex-wrap justify-between gap-2 text-sm">
                <span className="font-semibold">Choose {config.label.toLowerCase()}</span>
                <span className="text-muted">{ids.length} of {COMPARE_LIMIT} chosen</span>
              </legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {options.map((item) => {
                  const checked = ids.includes(item.id)
                  return (
                    <label key={item.id} className={`flex items-start gap-3 rounded-xl border bg-page p-3 text-sm ${checked ? 'border-primary' : 'border-line'}`}>
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 accent-[var(--brand-purple)]"
                        checked={checked}
                        disabled={!checked && selected[mode].length >= COMPARE_LIMIT}
                        onChange={() => dispatch(toggleComparison({ mode, id: item.id }))}
                      />
                      <span className="min-w-0">
                        <span className="block font-medium">{item.name}</span>
                        <span className="block text-muted">{config.hint(item)}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
            {selected[mode].length > 0 && (
              <Button variant="ghost" size="sm" className="mt-3" onClick={() => dispatch(clearComparison(mode))}>
                Clear selection
              </Button>
            )}
          </Card>

          {chosen.length < 2 ? (
            <p className="text-sm text-muted">Choose one more to see the comparison.</p>
          ) : (
            <>
              <Table rows={config.rows} items={chosen.map((item) => withCareers(item, careers[item.id]))} />
              {mode === 'faculties' && (
                <p className="mt-2 text-sm text-muted">
                  Open a faculty for more:{' '}
                  {chosen.map((item, index) => (
                    <span key={item.id}>
                      {index > 0 && ', '}
                      <Link to={`/faculties/${item.id}`} className="text-primary underline">{item.name}</Link>
                    </span>
                  ))}
                </p>
              )}

              <Card className="mt-5">
                <CardTitle
                  action={
                    <Button icon="spark" size="sm" loading={result?.status === 'loading'} onClick={() => dispatch(runComparison({ mode, ids }))}>
                      {result?.status === 'succeeded' ? 'Ask again' : 'Ask AI to compare'}
                    </Button>
                  }
                >
                  AI comparison
                </CardTitle>
                {!result && <p className="text-sm text-muted">Get a written summary of how these differ.</p>}
                {result?.status === 'loading' && <LoadingBlock label="Comparing. This can take up to a minute." />}
                {result?.status === 'failed' && <Alert tone="error">{result.error?.message}</Alert>}
                {result?.status === 'succeeded' && (
                  <>
                    <RichText>{result.text}</RichText>
                    <p className="mt-4 text-xs text-muted">Written by AI. Check important facts with the university.</p>
                  </>
                )}
              </Card>
            </>
          )}
        </>
      )}
    </>
  )
}
//compare two or more faculties