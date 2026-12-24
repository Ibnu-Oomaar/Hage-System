# Backend gaps and issues

The public read-only catalog routes for universities, departments, faculties and career advisors are available at `/api/catalog/*`.
Remaining read-only routes are for you to decide on.

## Missing read-only routes for students

Career paths and assessment questions are still only served under `/api/admin/*`. Until public or
student routes exist, students cannot take the assessment (so there are no assessment-based recommendations to compare).

For each new route:

- answer in the same shape as the admin route,
- return only `ACTIVE` records,
- leave out `createdBy` and other internal fields,
- for assessment questions, leave out each option's `score`,
- then add the matching `VITE_..._ENDPOINT` variable in `.env`.

## Issues noticed while reading the backend

1. The university status filter and update do not accept `SUSPENDED`.
2. Search text is used as a regular expression without escaping (departments, faculties, career paths).
3. `aiExplanation` and `aiAnalysis` are limited to 5000 characters, so a long AI answer can fail with a 500.
4. The user bio limit is 500 in the controller and 300 in the schema.
5. `activate_University` is exported twice.
6. AI chat is not given any HAGE data, so its answers do not use your catalog.
7. Suspension reasons are not stored.
8. Faculties have no subjects or curriculum field.
9. A duplicate assessment question returns a generic 500, as does a question without `order`.
10. Some admin routes send `error.message` to the browser in 500 responses.
11. The user profile country defaults to `Somalia`, while universities default to `Somaliland`.
12. Updating a user as admin cannot clear the phone number.
