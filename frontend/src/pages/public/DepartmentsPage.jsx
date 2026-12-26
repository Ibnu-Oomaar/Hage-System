import { DepartmentCard } from '../../components/catalog/Cards.jsx'
import CatalogList from '../../components/catalog/CatalogList.jsx'
import { departmentCatalog } from '../../redux/user/departmentSlice.js'
import { universityCatalog } from '../../redux/user/universitySlice.js'

const PARENT = {
  param: 'university',
  catalog: universityCatalog,
  endpointKey: 'universities',
  allLabel: 'All universities',
}

export default function DepartmentsPage() {
  return (
    <CatalogList
      catalog={departmentCatalog}
      endpointKey="departments"
      envName="VITE_DEPARTMENTS_ENDPOINT"
      title="Departments"
      art="library"
      noun="departments"
      description="The departments inside each university."
      unavailableText="The department list is not open to visitors yet. Faculties that HAGE recommends to you will still show their department."
      parent={PARENT}
      renderItem={(department) => <DepartmentCard department={department} />}
    />
  )
}
