import { useEffect } from 'react'

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | HAGE` : 'HAGE: your future starts with the right choice'
  }, [title])
}
