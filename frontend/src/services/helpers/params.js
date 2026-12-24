/** Drops empty values so they are not sent as query parameters. */
export function cleanParams(params = {}) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null))
}

/*
 * The department, faculty and career-path search endpoints pass the search text
 * straight into a MongoDB regular expression, so characters such as "(" would
 * cause a server error. Escaping here makes the text match literally.
 */
export const escapeSearch = (value) => (value ? value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : value)

export const paginationOf = ({ page, totalPages, total }) => ({
  page: page || 1,
  totalPages: totalPages || 0,
  total: total || 0,
})
