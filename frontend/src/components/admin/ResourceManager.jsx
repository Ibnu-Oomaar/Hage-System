import { useCallback, useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { PAGE_SIZE } from '../../constants/options.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import { invalidateAdminDashboard } from '../../redux/admin/adminDashboardSlice.js'
import Button from '../common/Button.jsx'
import PageHeader from '../common/PageHeader.jsx'
import Pagination from '../common/Pagination.jsx'
import SearchForm from '../common/SearchForm.jsx'
import ConfirmDialog from '../feedback/ConfirmDialog.jsx'
import Modal from '../feedback/Modal.jsx'
import { LoadingBlock } from '../feedback/Spinner.jsx'
import { EmptyState, ErrorState } from '../feedback/States.jsx'
import { FilterSelect } from '../forms/Fields.jsx'
import ResourceForm from './ResourceForm.jsx'

function Details({ rows }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {rows
        .filter(([, value]) => value !== undefined && value !== null && value !== '' && !(Array.isArray(value) && !value.length))
        .map(([label, value]) => (
          <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 whitespace-pre-line break-words">{Array.isArray(value) ? value.join(', ') : value}</dd>
          </div>
        ))}
    </dl>
  )
}

/** Loads the full record before showing it, since list rows can be partial. */
function RecordLoader({ resource, id, children }) {
  const dispatch = useDispatch()
  const { record: current, status: currentStatus, error: currentError } = useSelector((state) => resource.selectOne(state, id))

  useEffect(() => {
    dispatch(resource.thunks.fetchOne(id))
  }, [dispatch, id, resource])

  if (currentStatus === 'failed') return <ErrorState error={currentError} />
  if (currentStatus !== 'succeeded' || current?._id !== id) return <LoadingBlock />
  return children(current)
}

/**
 * The list, search, filter, create, view, edit and status screens shared by the
 * admin resources.
 *
 * columns:  [{ header, cell(item) }]
 * actions:  (item) => [{ action, label, title, message, destructive, reason, done }]
 * fields:   form definitions, see utils/resourceForm.js
 * details:  (record) => [[label, value]]
 * preview:  (values, record) => how the record in the form will look
 */
export default function ResourceManager({
  resource,
  title,
  description,
  noun,
  plural,
  nameOf = (item) => item.name,
  searchLabel,
  filters = [],
  columns,
  actions,
  fields,
  transform,
  details,
  preview,
  topContent,
  art,
  canCreate = true,
}) {
  useDocumentTitle(title)
  const dispatch = useDispatch()
  const [params, setParams] = useSearchParams()
  const [dialog, setDialog] = useState(null)

  const query = params.toString()
  const listQuery = useMemo(() => {
    const values = Object.fromEntries(new URLSearchParams(query))
    return { ...values, page: Number(values.page) || 1, limit: PAGE_SIZE }
  }, [query])
  const { items, pagination, status: listStatus, error: listError, hasData } = useSelector((state) => resource.selectList(state, listQuery))
  const { mutationStatus, mutationError } = useSelector(resource.select)
  const load = useCallback(() => {
    dispatch(resource.thunks.fetchList(listQuery))
  }, [dispatch, listQuery, resource])
  useEffect(load, [load])

  function setParam(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next)
  }

  function open(type, extra) {
    dispatch(resource.actions.clearMutation())
    setDialog({ type, ...extra })
  }
  const close = () => setDialog(null)

  async function run(thunk, message) {
    try {
      await dispatch(thunk).unwrap()
      dispatch(invalidateAdminDashboard())
      dispatch(notify(message))
      close()
      load()
    } catch {
      // The dialog shows the error from the resource slice.
    }
  }

  const filtered = ['search', 'specialization', ...filters.map((filter) => filter.key)].some((key) => params.get(key))
  const createButton = canCreate && (
    <Button icon="plus" onClick={() => open('create')}>
      Add {noun}
    </Button>
  )

  return (
    <>
      <PageHeader art={art} title={title} description={description} actions={createButton} />
      {topContent}

      {(searchLabel || filters.length > 0) && (
        <div className="mb-4 flex flex-wrap gap-3">
          {searchLabel && (
            <SearchForm
              key={params.get(searchLabel.param || 'search') || ''}
              label={searchLabel.label}
              initialValue={params.get(searchLabel.param || 'search') || ''}
              onSearch={(value) => setParam(searchLabel.param || 'search', value)}
            />
          )}
          {filters.map((filter) => (
            <FilterSelect
              key={filter.key}
              label={filter.label}
              allLabel={filter.allLabel}
              options={filter.options}
              value={params.get(filter.key) || ''}
              onChange={(value) => setParam(filter.key, value)}
            />
          ))}
        </div>
      )}

      {listStatus === 'failed' && !hasData ? (
        <ErrorState error={listError} onRetry={load} />
      ) : listStatus !== 'succeeded' && !hasData ? (
        <LoadingBlock label={`Loading ${plural}…`} />
      ) : items.length === 0 ? (
        <EmptyState
          title={filtered ? `No ${plural} match` : `No ${plural} yet`}
          actions={filtered ? <Button variant="secondary" onClick={() => setParams({})}>Clear filters</Button> : createButton}
        >
          {filtered ? 'Change the search or filters.' : `Records you add will be listed here.`}
        </EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-line">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-card text-muted">
                <tr>
                  {columns.map((column) => (
                    <th key={column.header} scope="col" className="whitespace-nowrap px-4 py-3 font-medium">{column.header}</th>
                  ))}
                  <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id} className="border-t border-line align-top">
                    {columns.map((column) => (
                      <td key={column.header} className="min-w-32 max-w-xs break-words px-4 py-3">{column.cell(item)}</td>
                    ))}
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-1 whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => open('view', { id: item._id })} aria-label={`View ${nameOf(item)}`}>
                          View
                        </Button>
                        {fields && item.status !== 'DELETED' && (
                          <Button variant="ghost" size="sm" onClick={() => open('edit', { id: item._id })} aria-label={`Edit ${nameOf(item)}`}>
                            Edit
                          </Button>
                        )}
                        {actions(item).map((entry) => (
                          <Button
                            key={entry.action}
                            variant="ghost"
                            size="sm"
                            className={entry.destructive ? '!text-danger' : ''}
                            onClick={() => open('action', { item, entry })}
                            aria-label={`${entry.label} ${nameOf(item)}`}
                          >
                            {entry.label}
                          </Button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-muted">{pagination.total} {pagination.total === 1 ? noun : plural}</p>
          <Pagination pagination={pagination} noun={plural} onChange={(page) => setParam('page', String(page))} />
        </>
      )}

      {dialog?.type === 'create' && (
        <Modal title={`Add ${noun}`} size="drawer" onClose={close}>
          <ResourceForm
            fields={fields}
            record={null}
            transform={transform}
            preview={preview}
            submitLabel={`Add ${noun}`}
            loading={mutationStatus === 'loading'}
            error={mutationError}
            onCancel={close}
            onSubmit={(body) => run(resource.thunks.create(body), `Added the ${noun}.`)}
          />
        </Modal>
      )}

      {dialog?.type === 'edit' && (
        <Modal title={`Edit ${noun}`} size="drawer" onClose={close}>
          <RecordLoader resource={resource} id={dialog.id}>
            {(record) => (
              <ResourceForm
                fields={fields}
                record={record}
                transform={transform}
                preview={preview}
                submitLabel="Save changes"
                loading={mutationStatus === 'loading'}
                error={mutationError}
                onCancel={close}
                onSubmit={(body) =>
                  Object.keys(body).length
                    ? run(resource.thunks.update({ id: record._id, data: body }), 'Changes saved.')
                    : close()
                }
              />
            )}
          </RecordLoader>
        </Modal>
      )}

      {dialog?.type === 'view' && (
        <Modal title={`${noun.charAt(0).toUpperCase()}${noun.slice(1)} details`} size="drawer" onClose={close}>
          <RecordLoader resource={resource} id={dialog.id}>
            {(record) => <Details rows={details(record)} />}
          </RecordLoader>
        </Modal>
      )}

      {dialog?.type === 'action' && (
        <ConfirmDialog
          title={dialog.entry.title || `${dialog.entry.label} ${noun}?`}
          confirmLabel={dialog.entry.label}
          destructive={dialog.entry.destructive}
          reason={dialog.entry.reason}
          loading={mutationStatus === 'loading'}
          error={mutationError}
          onClose={close}
          onConfirm={(reason) =>
            run(
              resource.thunks.runAction({
                id: dialog.item._id,
                action: dialog.entry.action,
                data: dialog.entry.reason ? { reason } : undefined,
              }),
              dialog.entry.done,
            )
          }
        >
          <strong className="text-ink">{nameOf(dialog.item)}</strong>. {dialog.entry.message}
        </ConfirmDialog>
      )}
    </>
  )
}
