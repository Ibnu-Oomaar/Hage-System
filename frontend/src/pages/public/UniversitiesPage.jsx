import { UniversityCard } from '../../components/catalog/Cards.jsx'
import CatalogList from '../../components/catalog/CatalogList.jsx'
import { PageEnd, PageIntro, PillLink } from '../../components/layout/PageParts.jsx'
import { universityCatalog } from '../../redux/user/universitySlice.js'

export default function UniversitiesPage() {
  return (
    <>
      <CatalogList
        catalog={universityCatalog}
        endpointKey="universities"
        envName="VITE_UNIVERSITIES_ENDPOINT"
        title="Universities"
        noun="universities"
        intro={
          <div className="mb-10">
            <PageIntro label="Universities" title="Universities in Somaliland" art="campus">
              Each university on HAGE is listed with where it is, how to reach it and the departments and faculties it
              offers.
            </PageIntro>
          </div>
        }
        unavailableText="The university list is not open to visitors yet. Faculties that HAGE recommends to you will still show their university."
        renderItem={(university) => <UniversityCard university={university} />}
      />
      <PageEnd title="Not sure which university fits?">
        <PillLink to="/features">See what HAGE can do</PillLink>
        <PillLink to="/faculties" light>Browse faculties</PillLink>
      </PageEnd>
    </>
  )
}
