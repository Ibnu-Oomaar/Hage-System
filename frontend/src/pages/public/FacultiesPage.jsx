import { FacultyCard } from '../../components/catalog/Cards.jsx'
import CatalogList from '../../components/catalog/CatalogList.jsx'
import { departmentCatalog } from '../../redux/user/departmentSlice.js'
import { facultyCatalog } from '../../redux/user/facultySlice.js'

const PARENT = {
  param: 'department',
  catalog: departmentCatalog,
  endpointKey: 'departments',
  allLabel: 'All departments',
}

export default function FacultiesPage() {
  return (
    <CatalogList
      catalog={facultyCatalog}
      endpointKey="faculties"
      envName="VITE_FACULTIES_ENDPOINT"
      title="Faculties"
      noun="faculties"
      description="What you can study. Open a faculty to see where it is taught, then save or compare it."
      unavailableText="The faculty list is not open to visitors yet. Signed-in students can still ask for AI faculty suggestions."
      parent={PARENT}
      renderItem={(faculty) => <FacultyCard faculty={faculty} />}
    />
  )
}
