export const nameOf = (person) => [person?.firstName, person?.lastName].filter(Boolean).join(' ')

export const initialsOf = (person) =>
  `${person?.firstName?.[0] || ''}${person?.lastName?.[0] || ''}`.toUpperCase() || '?'
