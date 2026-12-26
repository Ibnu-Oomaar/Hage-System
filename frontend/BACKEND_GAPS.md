# Backend gaps and issues

These notes describe remaining gaps in student-facing catalog functionality.

## Missing read-only routes for students

Universities, departments, faculties, career paths and career advisors are only served under `/api/admin/*`.
The assessment questions have an authenticated student route at
`/api/user/assessment-results/questions`; students can take the assessment when it is published, open, and has
active questions for all four sections and all six scored RIASEC dimensions.

For each new route:

- answer in the same shape as the admin route,
- return only `ACTIVE` records,
- leave out `createdBy` and other internal fields,
- then set the matching `VITE_..._ENDPOINT` variable in `.env`.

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
