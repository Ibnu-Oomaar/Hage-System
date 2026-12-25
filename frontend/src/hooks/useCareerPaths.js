import { useEffect, useState } from 'react'
import { isCatalogEnabled } from '../constants/catalog.js'
import { fetchCareerPaths } from '../services/api/user/catalogApi.js'

/**
 * Career paths of several faculties, as { [facultyId]: records }. A faculty whose
 * request fails or has not answered yet is simply absent, as are all of them while
 * the server offers students no career paths.
 */
export function useCareerPaths(facultyIds) {
  const [paths, setPaths] = useState({})
  const key = isCatalogEnabled('careerPaths') ? [...facultyIds].sort().join() : ''

  useEffect(() => {
    if (!key) return undefined
    let current = true
    const ids = key.split(',')
    Promise.allSettled(ids.map((id) => fetchCareerPaths(id))).then((results) => {
      if (!current) return
      const found = results.flatMap((result, index) => (result.status === 'fulfilled' ? [[ids[index], result.value]] : []))
      setPaths((known) => ({ ...known, ...Object.fromEntries(found) }))
    })
    return () => {
      current = false
    }
  }, [key])

  return paths
}
