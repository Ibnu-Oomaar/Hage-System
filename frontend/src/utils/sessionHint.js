/*
 * The session cookies are httpOnly, so the app cannot read them. This flag only
 * records that someone signed in on this browser, so public pages do not probe
 * the profile endpoint (and log a 401) for every anonymous visitor.
 * It grants nothing: the backend decides what each request may do.
 */
const key = (audience) => `hage-${audience}-session`

export function hasSessionHint(audience) {
  try {
    return window.localStorage.getItem(key(audience)) === '1'
  } catch {
    return false
  }
}

export function setSessionHint(audience, present) {
  try {
    if (present) window.localStorage.setItem(key(audience), '1')
    else window.localStorage.removeItem(key(audience))
  } catch {
    // Storage can be blocked; the only cost is one extra profile check.
  }
}
