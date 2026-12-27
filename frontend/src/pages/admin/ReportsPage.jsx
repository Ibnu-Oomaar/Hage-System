import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import Badge from '../../components/common/Badge.jsx'
import Button from '../../components/common/Button.jsx'
import Card, { CardTitle } from '../../components/common/Card.jsx'
import Icon from '../../components/common/Icon.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import ConfirmDialog from '../../components/feedback/ConfirmDialog.jsx'
import { Alert, EmptyState, ErrorState } from '../../components/feedback/States.jsx'
import { LoadingBlock } from '../../components/feedback/Spinner.jsx'
import Modal from '../../components/feedback/Modal.jsx'
import { CheckboxField, SelectField, TextAreaField, TextField } from '../../components/forms/Fields.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import { PAGE_SIZE } from '../../constants/options.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import {
  clearCurrentReport,
  clearDeleteError,
  deleteReport,
  fetchReport,
  fetchReports,
  fetchReportSummary,
  generateCustomReport,
  generateFullReport,
  generateModuleReport,
} from '../../redux/admin/reportSlice.js'
import { notify } from '../../redux/shared/notificationSlice.js'
import { reportApi } from '../../services/api/admin/reportApi.js'
import { formatDateTime, humanize } from '../../utils/format.js'

const REPORT_TYPES = ['FULL_SYSTEM', 'MODULE', 'CUSTOM']
const GENERATION_STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']
const EMPTY_FILTERS = {
  startDate: '',
  endDate: '',
  status: '',
  university: '',
  department: '',
  faculty: '',
}
const OBJECT_ID_FIELDS = ['university', 'department', 'faculty']

const errorMessage = (error) => error?.message || 'The request could not be completed.'

const formatBytes = (bytes = 0) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function filtersForRequest(filters) {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''))
}

function ReportFilters({ filters, onChange }) {
  const set = (name) => (event) => onChange({ ...filters, [name]: event.target.value })

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <TextField label="Created from" type="date" value={filters.startDate} onChange={set('startDate')} />
      <TextField label="Created through" type="date" value={filters.endDate} onChange={set('endDate')} />
      <TextField label="Status" value={filters.status} onChange={set('status')} placeholder="For example, ACTIVE" />
      <TextField label="University ID" value={filters.university} onChange={set('university')} />
      <TextField label="Department ID" value={filters.department} onChange={set('department')} />
      <TextField label="Faculty ID" value={filters.faculty} onChange={set('faculty')} />
    </div>
  )
}

function ReportDetails({ reportId, onClose }) {
  const dispatch = useDispatch()
  const { current: report, currentStatus: status, currentError: error } = useSelector((state) => state.adminReports)

  useEffect(() => {
    dispatch(fetchReport(reportId))
    return () => dispatch(clearCurrentReport())
  }, [dispatch, reportId])

  return (
    <Modal title="Report details" onClose={onClose}>
      {status === 'failed' ? (
        <ErrorState error={error} onRetry={() => dispatch(fetchReport(reportId))} />
      ) : status !== 'succeeded' || !report ? (
        <LoadingBlock label="Loading report details…" />
      ) : (
        <div className="space-y-4 text-sm">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div><dt className="text-muted">Title</dt><dd className="font-medium">{report.title}</dd></div>
            <div><dt className="text-muted">Type</dt><dd>{humanize(report.reportType)}</dd></div>
            <div><dt className="text-muted">Generated</dt><dd>{formatDateTime(report.generatedAt || report.createdAt)}</dd></div>
            <div><dt className="text-muted">Status</dt><dd><GenerationStatus status={report.generationStatus} /></dd></div>
            <div><dt className="text-muted">Records</dt><dd>{report.recordCount ?? 0}</dd></div>
            <div><dt className="text-muted">File format</dt><dd>{report.fileFormat || 'XLSX'}</dd></div>
            <div><dt className="text-muted">File</dt><dd className="break-all">{report.fileName || 'Not available'}</dd></div>
            <div><dt className="text-muted">Size</dt><dd>{formatBytes(report.fileSize)}</dd></div>
          </dl>
          {report.description && <p className="leading-6">{report.description}</p>}
          {report.generationStatus === 'FAILED' && report.errorMessage && (
            <Alert tone="error">{report.errorMessage}</Alert>
          )}
          <div>
            <h3 className="mb-2 font-semibold">Included modules</h3>
            {report.moduleRecordCounts?.length ? (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {report.moduleRecordCounts.map((module) => (
                  <li key={module.moduleName || module.collectionName} className="flex justify-between gap-3 px-3 py-2">
                    <span>{module.moduleName || module.collectionName}</span>
                    <span className="tabular-nums">{module.recordCount}</span>
                  </li>
                ))}
              </ul>
            ) : report.includedModules?.length ? (
              <p className="text-muted">{report.includedModules.join(', ')}</p>
            ) : (
              <p className="text-muted">No modules were recorded.</p>
            )}
          </div>
          {report.appliedFilters && Object.keys(report.appliedFilters).length > 0 && (
            <div>
              <h3 className="mb-2 font-semibold">Applied filters</h3>
              <pre className="overflow-x-auto rounded-xl bg-page p-3 text-xs">{JSON.stringify(report.appliedFilters, null, 2)}</pre>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

function GenerationStatus({ status }) {
  const tone = {
    COMPLETED: 'success',
    PROCESSING: 'warning',
    PENDING: 'info',
    FAILED: 'danger',
  }[status] || 'neutral'

  return <Badge tone={tone}>{humanize(status || 'Unknown')}</Badge>
}

function SummaryCard({ label, value, icon, accent }) {
  return (
    <Card className="relative overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{value ?? '—'}</p>
        </div>
        <span className={`grid size-10 place-items-center rounded-xl ${accent}`}>
          <Icon name={icon} size={20} />
        </span>
      </div>
    </Card>
  )
}

export default function ReportsPage() {
  useDocumentTitle('Reports')
  const dispatch = useDispatch()
  const [params, setParams] = useSearchParams()
  const {
    summary,
    summaryStatus,
    summaryError,
    items: reports,
    pagination,
    listStatus: historyStatus,
    listError: historyError,
    generationStatus,
    generationError,
    deleteStatus,
    deleteError,
  } = useSelector((state) => state.adminReports)
  const [mode, setMode] = useState('FULL_SYSTEM')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedCollections, setSelectedCollections] = useState([])
  const [collectionName, setCollectionName] = useState('')
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [selectedReportId, setSelectedReportId] = useState(null)
  const [reportToDelete, setReportToDelete] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)
  const [localGenerationError, setLocalGenerationError] = useState(null)
  const page = Math.max(Number(params.get('page')) || 1, 1)
  const reportType = params.get('reportType') || ''
  const generationFilter = params.get('generationStatus') || ''
  const overview = summary?.overview
  const collections = overview?.collections || []
  const isGenerating = generationStatus === 'loading'
  const isDeleting = deleteStatus === 'loading'

  useEffect(() => {
    dispatch(fetchReportSummary())
  }, [dispatch])

  useEffect(() => {
    dispatch(fetchReports({ page, limit: PAGE_SIZE, reportType, generationStatus: generationFilter }))
  }, [dispatch, page, reportType, generationFilter])

  function loadSummary() {
    dispatch(fetchReportSummary())
  }

  function loadReports(requestedPage = page) {
    dispatch(fetchReports({
      page: requestedPage,
      limit: PAGE_SIZE,
      reportType,
      generationStatus: generationFilter,
    }))
  }

  function setFilter(name, value) {
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(name, value)
      else next.delete(name)
      if (name !== 'page') next.delete('page')
      return next
    })
  }

  function toggleCollection(name) {
    setSelectedCollections((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
    )
  }

  async function generate(event) {
    event.preventDefault()
    setLocalGenerationError(null)

    if (!title.trim()) {
      setLocalGenerationError('Enter a title for the report.')
      return
    }
    if (description.length > 1000) {
      setLocalGenerationError('Description cannot exceed 1000 characters.')
      return
    }
    if (mode === 'CUSTOM' && selectedCollections.length === 0) {
      setLocalGenerationError('Select at least one collection for a custom report.')
      return
    }
    if (mode !== 'FULL_SYSTEM') {
      const invalidId = OBJECT_ID_FIELDS.find((name) => filters[name] && !/^[a-f\d]{24}$/i.test(filters[name]))
      if (invalidId) {
        setLocalGenerationError(`${humanize(invalidId)} ID must contain 24 hexadecimal characters.`)
        return
      }
      if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
        setLocalGenerationError('The start date must be on or before the end date.')
        return
      }
    }

    const common = { title: title.trim(), description: description.trim() }
    const reportFilters = filtersForRequest(filters)
    try {
      if (mode === 'FULL_SYSTEM') {
        await dispatch(generateFullReport(common)).unwrap()
      } else if (mode === 'MODULE') {
        await dispatch(generateModuleReport({ ...common, collectionName, filters: reportFilters })).unwrap()
      } else {
        await dispatch(generateCustomReport({ ...common, collectionNames: selectedCollections, filters: reportFilters })).unwrap()
      }
      dispatch(notify('Report generated and saved.'))
      setTitle('')
      setDescription('')
      setParams((current) => {
        const next = new URLSearchParams(current)
        next.delete('page')
        return next
      })
      loadSummary()
      loadReports(1)
    } catch (error) {
      setLocalGenerationError(errorMessage(error))
    }
  }

  async function download(report) {
    setDownloadingId(report._id)
    try {
      const result = await reportApi.download(report._id)
      const url = URL.createObjectURL(result.blob)
      const link = document.createElement('a')
      link.href = url
      link.download = result.fileName || report.fileName || `HAGE-${report.reportType}-report.xlsx`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      dispatch(notify(errorMessage(error), 'error'))
    } finally {
      setDownloadingId(null)
    }
  }

  async function removeReport() {
    if (!reportToDelete) return
    try {
      await dispatch(deleteReport(reportToDelete._id)).unwrap()
      dispatch(notify('Report and archived file deleted.'))
      const nextPage = reports.length === 1 && page > 1 ? page - 1 : page
      setReportToDelete(null)
      setParams((current) => {
        const next = new URLSearchParams(current)
        if (nextPage === 1) next.delete('page')
        else next.set('page', String(nextPage))
        return next
      })
      loadSummary()
      loadReports(nextPage)
    } catch (error) {
      dispatch(notify(errorMessage(error), 'error'))
    }
  }

  return (
    <>
      <PageHeader
        title="Reports"
        description="Create, review, and download Excel reports from HAGE data."
        actions={(
          <Button
            variant="secondary"
            icon="refresh"
            loading={summaryStatus === 'loading' || historyStatus === 'loading'}
            onClick={() => {
              loadSummary()
              loadReports()
            }}
          >
            Refresh
          </Button>
        )}
      />

      {summaryStatus === 'failed' ? (
        <ErrorState title="Report overview could not be loaded" error={summaryError} onRetry={loadSummary} />
      ) : summaryStatus === 'succeeded' ? (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="Total generated reports" value={overview?.totalReports ?? 0} icon="report" accent="bg-primary/10 text-primary" />
          <SummaryCard label="Full system reports" value={summary.counts.FULL_SYSTEM} icon="building" accent="bg-accent/10 text-accent-ink" />
          <SummaryCard label="Module reports" value={summary.counts.MODULE} icon="layers" accent="bg-primary/10 text-primary" />
          <SummaryCard label="Custom reports" value={summary.counts.CUSTOM} icon="spark" accent="bg-accent/10 text-accent-ink" />
        </div>
      ) : (
        <LoadingBlock label="Loading report overview…" />
      )}

      <Card className="mb-5">
        <CardTitle>Recent reports</CardTitle>
        {summaryStatus === 'failed' ? (
          <p className="text-sm text-muted">Recent reports are unavailable until the overview loads.</p>
        ) : summaryStatus !== 'succeeded' ? (
          <LoadingBlock label="Loading recent reports…" />
        ) : summary.recent.length === 0 ? (
          <p className="text-sm text-muted">No reports have been generated yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {summary.recent.map((report) => (
              <li key={report._id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <button type="button" className="truncate text-left font-medium text-primary hover:underline" onClick={() => setSelectedReportId(report._id)}>
                    {report.title}
                  </button>
                  <p className="mt-1 text-xs text-muted">{humanize(report.reportType)} · {formatDateTime(report.generatedAt || report.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <GenerationStatus status={report.generationStatus} />
                  <Button size="sm" variant="ghost" onClick={() => setSelectedReportId(report._id)}>View</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mb-6">
        <CardTitle>Generate a report</CardTitle>
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Report type">
          {REPORT_TYPES.map((type) => (
            <Button key={type} size="sm" variant={mode === type ? 'primary' : 'secondary'} disabled={isGenerating} onClick={() => setMode(type)}>
              {humanize(type)}
            </Button>
          ))}
        </div>

        <form onSubmit={generate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Report title" required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} />
            <TextAreaField label="Description" maxLength={1000} rows={2} value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>

          {mode === 'FULL_SYSTEM' ? (
            <Alert>Includes every available collection. Sensitive fields are removed by the backend before export.</Alert>
          ) : mode === 'MODULE' ? (
            <SelectField
              label="Collection"
              required
              placeholder="Choose a collection"
              options={collections.map((item) => ({ value: item.collectionName, label: `${item.collectionName} (${item.recordCount} records)` }))}
              value={collectionName}
              onChange={(event) => setCollectionName(event.target.value)}
            />
          ) : (
            <div>
              <p className="mb-2 text-sm font-medium">Collections</p>
              {summaryStatus === 'failed' ? (
                <Alert tone="error">Load the report overview before choosing collections.</Alert>
              ) : collections.length ? (
                <div className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-2 lg:grid-cols-3">
                  {collections.map((item) => (
                    <CheckboxField key={item.collectionName} label={`${item.collectionName} (${item.recordCount})`} checked={selectedCollections.includes(item.collectionName)} onChange={() => toggleCollection(item.collectionName)} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">No collections are available.</p>
              )}
            </div>
          )}

          {mode !== 'FULL_SYSTEM' && (
            <details className="rounded-xl border border-line p-4">
              <summary className="cursor-pointer font-medium">Optional data filters</summary>
              <div className="mt-4">
                <ReportFilters filters={filters} onChange={setFilters} />
                <p className="mt-2 text-xs text-muted">Filters apply to matching fields in the selected collection or collections. IDs must be MongoDB ObjectIds.</p>
              </div>
            </details>
          )}

          {(localGenerationError || generationError) && <Alert tone="error">{localGenerationError || errorMessage(generationError)}</Alert>}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              icon="plus"
              loading={isGenerating}
              disabled={mode !== 'FULL_SYSTEM' && (summaryStatus !== 'succeeded' || collections.length === 0 || (mode === 'MODULE' && !collectionName))}
            >
              Generate {humanize(mode).toLowerCase()} report
            </Button>
            {isGenerating && <span className="text-sm text-muted">Preparing workbook and saving the Excel file… Larger reports can take a few minutes.</span>}
          </div>
        </form>
      </Card>

      <section aria-labelledby="report-history-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="report-history-title" className="text-xl font-semibold">Report history</h2>
            <p className="mt-1 text-sm text-muted">Saved reports and their archived Excel files.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <SelectField label="Report type" placeholder="All types" options={REPORT_TYPES.map((value) => ({ value, label: humanize(value) }))} value={reportType} onChange={(event) => setFilter('reportType', event.target.value)} />
            <SelectField label="Generation status" placeholder="All statuses" options={GENERATION_STATUSES.map((value) => ({ value, label: humanize(value) }))} value={generationFilter} onChange={(event) => setFilter('generationStatus', event.target.value)} />
          </div>
        </div>

        {historyStatus === 'failed' ? (
          <ErrorState error={historyError} onRetry={() => loadReports()} />
        ) : historyStatus !== 'succeeded' ? (
          <LoadingBlock label="Loading report history…" />
        ) : reports.length === 0 ? (
          <EmptyState title="No reports found" icon="report">Generated reports will appear here.</EmptyState>
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-card text-muted">
                  <tr>
                    {['Report title', 'Report type', 'Generated date', 'File format', 'Status', 'Actions'].map((header) => (
                      <th key={header} scope="col" className="whitespace-nowrap px-4 py-3 font-medium">{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report._id} className="border-t border-line align-middle">
                      <th scope="row" className="min-w-52 px-4 py-3 text-left font-medium">
                        <button type="button" className="text-primary hover:underline" onClick={() => setSelectedReportId(report._id)}>{report.title}</button>
                        <span className="mt-0.5 block text-xs font-normal text-muted">
                          {report.generatedBy ? [report.generatedBy.firstName, report.generatedBy.lastName].filter(Boolean).join(' ') : 'Admin'}
                        </span>
                      </th>
                      <td className="whitespace-nowrap px-4 py-3">{humanize(report.reportType)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{formatDateTime(report.generatedAt || report.createdAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{report.fileFormat || 'XLSX'}</td>
                      <td className="px-4 py-3"><GenerationStatus status={report.generationStatus} /></td>
                      <td className="px-4 py-2">
                        <div className="flex justify-end gap-1 whitespace-nowrap">
                          <Button size="sm" variant="ghost" disabled={!report.storageFileId || report.generationStatus !== 'COMPLETED'} loading={downloadingId === report._id} onClick={() => download(report)}>Download</Button>
                          <Button size="sm" variant="ghost" onClick={() => setSelectedReportId(report._id)}>Details</Button>
                          <Button size="sm" variant="ghost" className="!text-danger" onClick={() => {
                            dispatch(clearDeleteError())
                            setReportToDelete(report)
                          }}>Delete</Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} noun="reports" onChange={(next) => setFilter('page', String(next))} />
          </>
        )}
      </section>

      {selectedReportId && <ReportDetails reportId={selectedReportId} onClose={() => setSelectedReportId(null)} />}
      {reportToDelete && (
        <ConfirmDialog
          title="Delete this report?"
          confirmLabel="Delete report"
          destructive
          loading={isDeleting}
          error={deleteError}
          onConfirm={removeReport}
          onClose={() => {
            setReportToDelete(null)
          }}
        >
          This permanently deletes “{reportToDelete.title}” and its archived Excel file.
        </ConfirmDialog>
      )}
    </>
  )
}
