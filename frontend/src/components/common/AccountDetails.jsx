import { StatusBadge } from './Badge.jsx'
import Badge from './Badge.jsx'
import Card, { CardTitle } from './Card.jsx'
import VerifiedTick from './VerifiedTick.jsx'
import { formatDate, humanize } from '../../utils/format.js'

export default function AccountDetails({ account, extra = [], note }) {
  const name = [account?.firstName, account?.lastName].filter(Boolean).join(' ')
  const rows = [
    ['Name', name && (
      <>
        {name} <VerifiedTick show={account?.isEmailVerified} />
      </>
    )],
    ['Email', account?.email],
    ['Phone', account?.phone],
    ...extra,
    ['Sign-in method', account?.authProvider && humanize(account.authProvider)],
    ['Member since', formatDate(account?.createdAt)],
  ].filter(([, value]) => value)

  return (
    <Card>
      <CardTitle
        action={
          <span className="flex gap-2">
            <StatusBadge status={account?.status} />
            {account?.isEmailVerified && <Badge tone="success">Email verified</Badge>}
          </span>
        }
      >
        Your details
      </CardTitle>
      <dl className="divide-y divide-line text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr]">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 break-words font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-3 text-sm leading-6 text-muted">{note}</p>}
    </Card>
  )
}
