import { useCallback, useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Button from '../../components/common/Button.jsx'
import Card from '../../components/common/Card.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import RemoteImage from '../../components/common/RemoteImage.jsx'
import SearchForm from '../../components/common/SearchForm.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import { EmptyState, ErrorState, UnavailableState } from '../../components/feedback/States.jsx'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { CARD_PAGE_SIZE } from '../../constants/options.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { advisorCatalog } from '../../redux/user/advisorSlice.js'
import { plural } from '../../utils/format.js'

function AdvisorCard({ advisor }) {
  return (
    <Card as="article" className="flex h-full flex-col">
      <div className="flex items-center gap-3">
        <RemoteImage src={advisor.profileImage} icon="user" className="size-14 rounded-full" />
        <div className="min-w-0">
          <h2 className="font-semibold">{advisor.fullName}</h2>
          <p className="text-sm text-muted">{plural(advisor.experienceYears || 0, 'year')} of experience</p>
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {advisor.specialization?.map((item) => (
          <li key={item} className="rounded-full border border-accent/40 px-2.5 py-0.5 text-xs text-accent-ink">{item}</li>
        ))}
      </ul>
      {advisor.bio && <p className="mt-3 text-sm leading-6 text-muted">{advisor.bio}</p>}
      {advisor.qualifications?.length > 0 && <p className="mt-3 text-sm">{advisor.qualifications.join(', ')}</p>}
      {advisor.languages?.length > 0 && <p className="mt-1 text-sm text-muted">Speaks {advisor.languages.join(', ')}</p>}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {advisor.email && (
          <a href={`mailto:${advisor.email}`} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-on-primary">
            Email
          </a>
        )}
        {advisor.phone && (
          <a href={`tel:${advisor.phone}`} className="rounded-lg border border-line bg-raised px-3 py-1.5 text-sm font-semibold">
            Call {advisor.phone}
          </a>
        )}
      </div>
    </Card>
  )
}

function Directory() {
  const dispatch = useDispatch()
  const [query, setQuery] = useState({ page: 1, specialization: '' })
  const listQuery = useMemo(() => ({ ...query, limit: CARD_PAGE_SIZE }), [query])
  const { items, pagination, status: listStatus, error: listError, hasData } = useSelector((state) => advisorCatalog.selectList(state, listQuery))

  const load = useCallback(() => {
    dispatch(advisorCatalog.thunks.fetchList(listQuery))
  }, [dispatch, listQuery])
  useEffect(load, [load])

  return (
    <>
      <div className="mb-5 flex">
        <SearchForm
          label="Filter by exact specialization"
          onSearch={(specialization) => setQuery({ page: 1, specialization })}
        />
      </div>
      {listStatus === 'failed' && !hasData ? (
        <ErrorState error={listError} onRetry={load} />
      ) : listStatus !== 'succeeded' && !hasData ? (
        <LoadingBlock />
      ) : items.length === 0 ? (
        <EmptyState icon="users" title={query.specialization ? 'No advisor has that specialization' : 'No advisors are listed yet'}>
          {query.specialization ? 'The filter needs the exact wording. Clear it to see everyone.' : 'Please check back later.'}
        </EmptyState>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2">
            {items.map((advisor) => (
              <li key={advisor._id}>
                <AdvisorCard advisor={advisor} />
              </li>
            ))}
          </ul>
          <Pagination pagination={pagination} noun="advisors" onChange={(page) => setQuery({ ...query, page })} />
        </>
      )}
    </>
  )
}

export default function AdvisorsPage() {
  useDocumentTitle('Career advisors')

  return (
    <>
      <PageHeader art="advisors" title="Career advisors" description="People you can contact about what to study and where it can lead." />
      {isCatalogEnabled('careerAdvisors') ? (
        <Directory />
      ) : (
        <UnavailableState
          title="The advisor directory is not open yet"
          envName="VITE_CAREER_ADVISORS_ENDPOINT"
          actions={<Button to="/chat">Open AI chat</Button>}
        >
          HAGE cannot show advisor contacts to students at the moment. Your school or university admissions office can
          also help with these questions.
        </UnavailableState>
      )}
    </>
  )
}
//advisors