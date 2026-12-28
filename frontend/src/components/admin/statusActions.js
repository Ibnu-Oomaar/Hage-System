/**
 * The activate, deactivate and suspend buttons of a catalog record.
 * `allowDelete` adds a delete action for selected catalog resources.
 * `suspendReason` is for resources whose suspend endpoint requires one.
 */
export function statusActions(noun, { suspendReason = false, allowDelete = false } = {}) {
  return (item) => {
    if (item.status === 'DELETED') return []

    return [
      item.status !== 'ACTIVE' && {
        action: 'activate',
        label: 'Activate',
        message: `The ${noun} becomes active and can be used again.`,
        done: `Activated the ${noun}.`,
      },
      item.status === 'ACTIVE' && {
        action: 'deactivate',
        label: 'Deactivate',
        destructive: true,
        message: `The ${noun} is marked inactive until you activate it again. Nothing is deleted.`,
        done: `Deactivated the ${noun}.`,
      },
      item.status !== 'SUSPENDED' && {
        action: 'suspend',
        label: 'Suspend',
        destructive: true,
        reason: suspendReason ? { maxLength: 500 } : undefined,
        message: `The ${noun} is blocked until you activate it again.`,
        done: `Suspended the ${noun}.`,
      },
      allowDelete && {
        action: 'remove',
        label: 'Delete',
        destructive: true,
        message: `The ${noun} will be marked deleted and cannot be restored from this app.`,
        done: `Deleted the ${noun}.`,
      },
    ].filter(Boolean)
  }
}

/** Parent records for a form dropdown: active ones, plus the current one. */
export function parentOptions(options, current) {
  const list = options
    .filter((option) => option.status === 'ACTIVE')
    .map((option) => ({ value: option._id, label: option.name }))
  if (current?._id && !list.some((option) => option.value === current._id)) {
    list.unshift({ value: current._id, label: `${current.name} (not active)` })
  }
  return list
}
