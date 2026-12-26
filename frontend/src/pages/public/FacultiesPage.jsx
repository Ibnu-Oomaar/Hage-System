import { FacultyCard } from '../../components/catalog/Cards.jsx'
import CatalogList from '../../components/catalog/CatalogList.jsx'
import CompareBar from '../../components/catalog/CompareBar.jsx'
import FacultyActions from '../../components/catalog/FacultyActions.jsx'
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
      art="library"
      noun="faculties"
      description="What you can study. Open a faculty to see where it is taught, then save or compare it."
      unavailableText="The faculty list is not open to visitors yet. Signed-in students can still ask for AI faculty suggestions."
      parent={PARENT}
      footer={<CompareBar />}
      renderItem={(faculty) => (
        <FacultyCard faculty={faculty}>
          <FacultyActions facultyId={faculty._id} />
        </FacultyCard>
      )}
    />
  )
}
