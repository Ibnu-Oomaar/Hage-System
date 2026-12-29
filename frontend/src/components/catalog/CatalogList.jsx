import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { isCatalogEnabled } from '../../constants/catalog.js'
import { CARD_PAGE_SIZE } from '../../constants/options.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import Button from '../common/Button.jsx'
import PageHeader from '../common/PageHeader.jsx'
import Pagination from '../common/Pagination.jsx'
import SearchForm from '../common/SearchForm.jsx'
import { LoadingBlock } from '../feedback/Spinner.jsx'
import { EmptyState, ErrorState, UnavailableState } from '../feedback/States.jsx'
import { FilterSelect } from '../forms/Fields.jsx'

const NO_OPTIONS = []

/**
 * A searchable, paged public list. `intro` replaces the plain heading, `art` draws beside it. `parent` adds a filter such as
 * "departments of one university": { param, catalog, endpointKey, allLabel }.
 */
export default function CatalogList({
  catalog,
  endpointKey,
  envName,
  title,
  description,
  noun,
  unavailableText,
  parent,
  renderItem,
  intro,
  footer,
  art,
}) {
  useDocumentTitle(title)
  const dispatch = useDispatch()
  const [params, setParams] = useSearchParams()
  const enabled = isCatalogEnabled(endpointKey)
  const page = Math.max(1, Number(params.get('page')) || 1)
  const search = params.get('q') || ''
  const parentId = parent ? params.get(parent.param) || '' : ''
  const parentEnabled = Boolean(parent) && isCatalogEnabled(parent.endpointKey)
  const query = { page, limit: CARD_PAGE_SIZE, search, ...(parent && parentId ? { [parent.param]: parentId } : {}) }
  const { items, pagination, status: listStatus, error: listError, hasData } = useSelector((state) => catalog.selectList(state, query))
  const parentOptions = useSelector((state) => (parent ? parent.catalog.selectOptions(state).items : NO_OPTIONS))

  const load = useCallback(() => {
    if (!enabled) return
    dispatch(catalog.thunks.fetchList(query))
  }, [catalog, dispatch, enabled, page, parent, parentId, search])

  useEffect(load, [load])

  useEffect(() => {
    if (parentEnabled) dispatch(parent.catalog.thunks.fetchOptions())
  }, [dispatch, parent, parentEnabled])

  // Changing a filter returns to the first page.
  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next)
  }

  let body
  if (!enabled) {
    body = (
      <UnavailableState
        art={art || 'campus'}
        title={`${title} cannot be browsed yet`}
        envName={envName}
        actions={<Button to="/how-it-works" variant="secondary">See how HAGE works</Button>}
      >
        {unavailableText}
      </UnavailableState>
    )
  } else if (listStatus === 'failed' && !hasData) {
    body = <ErrorState error={listError} onRetry={load} />
  } else if (listStatus !== 'succeeded' && !hasData) {
    body = <LoadingBlock label={`Loading ${noun}…`} />
  } else if (items.length === 0) {
    body = (
      <EmptyState
        title={search || parentId ? `No ${noun} match` : `No ${noun} yet`}
        actions={
          (search || parentId) && (
            <Button variant="secondary" onClick={() => setParams({})}>
              Clear search
            </Button>
          )
        }
      >
        {search || parentId ? 'Try a shorter name or remove the filter.' : `Published ${noun} will appear here.`}
      </EmptyState>
    )
  } else {
    body = (
      <>
        <ul className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item._id} className="grid">
              {renderItem(item)}
            </li>
          ))}
        </ul>
        <Pagination pagination={pagination} noun={noun} onChange={(next) => setFilter('page', String(next))} />
      </>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {intro || <PageHeader title={title} description={description} art={art} />}
      {enabled && (
        <div className="mb-6 flex flex-wrap gap-3">
          <SearchForm
            key={search}
            initialValue={search}
            label={`Search ${noun}`}
            onSearch={(value) => setFilter('q', value)}
          />
          {parentEnabled && (
            <FilterSelect
              label={parent.allLabel}
              allLabel={parent.allLabel}
              value={parentId}
              onChange={(value) => setFilter(parent.param, value)}
              options={parentOptions.map((option) => ({ value: option._id, label: option.name }))}
            />
          )}
        </div>
      )}
      {body}
      {footer}
    </div>
  )
}
