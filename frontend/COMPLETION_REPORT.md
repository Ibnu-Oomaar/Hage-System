# HAGE frontend: completion report

26 December 2026

Only the `frontend` folder was changed. The backend was read but not edited. Nothing was committed, pushed or deployed.

## 1. Pages

**Public**
- Home, About HAGE, How It Works, Universities, Features, FAQ, Contact Us
- Departments, Faculties
- University, department and faculty details
- AI guidance
- Page not found

**Accounts**
- Student: register, verify email, sign in, forgot password, reset password
- Admin: sign in, verify email, forgot password, reset password

**Student**
- Dashboard
- Assessment (list and details)
- Recommendations (list and details)
- Compare
- Saved faculties
- Career advisors
- AI chat
- Profile

**Admin**
- Dashboard
- Universities, departments, faculties, career paths
- Assessment questions
- Career advisors
- Students
- My account

## 2. Features

- Separate student and admin sign-in, with an httpOnly cookie
- Google sign-in button (needs `VITE_GOOGLE_CLIENT_ID`)
- Admin can add, edit, deactivate, suspend and activate records
- AI guidance, AI chat, assessment, recommendations, saving and comparing
- New dashboard design for admin and student
- Blue verified tick for accounts with a verified email
- Light, dark and system themes
- Phone, tablet and desktop layouts
- Pictures on the public pages, dashboards, page headers, cards and empty screens
- Page, scroll and hover animations, switched off for people who ask their device for less motion

### Pictures

The pictures are original drawings made in code for HAGE. They are not photographs. To use your own photo for one of them, see `src/constants/photos.js`.

University, department, faculty and advisor pictures come from the image address an admin types in. The backend has no file upload, so there is no upload button.

### Forms

- **Admin:** forms open in a side panel, grouped into sections, with a preview of the record, character counts, a picture preview and errors next to each field
- **Sign in and register:** new split layout, show or hide password, live password rules
- **AI guidance:** interests, strengths, subjects and goals are added as tags, with quick suggestions
- **Assessment:** one question at a time, large answer cards and a jump list
- **AI chat, change password, contact:** redesigned, with the same limits the backend applies

## 3. Redux slices (25)

- **Shared:** theme, notifications
- **Student:** userAuth, userProfile, userDashboard, university, department, faculty, assessment, recommendation, savedFaculty, comparison, advisor, chat, guidance
- **Admin:** adminAuth, adminProfile, adminDashboard, adminUniversities, adminDepartments, adminFaculties, adminCareerPaths, adminQuestions, adminAdvisors, adminUsers

## 4. API endpoints used

**Student sign-in, under `/api/user/auth`**
`register`, `verify-email`, `resend-verification-code`, `login`, `google-login`, `logout`, `forgot-password`, `verify-reset-code`, `reset-password`, `profile`, `change-password`

**Admin sign-in, under `/api/admin/auth`**
`login`, `logout`, `forgot-password`, `reset-password`, `verify-email`, `resend-verification`, `profile`, `change-password`

**Student data**

| Base path | Used for |
|---|---|
| `/api/user/assessment-results` | list, open, start, save answers, complete, delete |
| `/api/user/ai-recommendations` | list, open, generate, set status, delete |
| `/api/user/saved-faculties` | list, check, save, remove |
| `/api/user/ai/conversations` | list, open, create, send, regenerate, rename, clear, delete |
| `/api/user/ai` | analyze student, recommend faculties, compare faculties, departments and universities |

**Admin data:** `/api/admin/universities`, `departments`, `faculties`, `career-paths`, `assessment-questions`, `career-advisors`, `users`

## 5. Blocked because the backend has no route or field

| Feature | What is missing |
|---|---|
| Visitors and students browsing universities, departments, faculties, career paths and advisors | Read-only routes. These are only under `/api/admin/*` |
| Home page previews of universities and faculties | Same routes |
| Students taking the assessment | A route that returns the questions |
| Recommendations, saving and comparing faculties | They depend on the two items above |
| Subjects in faculty details and comparison | Faculties have no subjects field |
| Notifications (the bell in the design) | No notification system, so no bell is shown |
| Sending a message from Contact Us | No route. The form opens the visitor's email app instead |

The screens for these are built. Each says it is not open yet and shows no made-up data. When a read route exists, set its `VITE_..._ENDPOINT` in `.env`. See `BACKEND_GAPS.md`.

## 6. Tests

| Check | Result |
|---|---|
| Lint and production build | Passed |
| Main flows in a real browser (production build) | 29 of 29 passed |
| Public pages, light and dark, desktop and phone (production build) | 9 of 9 passed |
| Catalog screens, using the admin routes as stand-ins | 13 of 13 passed |
| Screenshots of the main pages and forms, desktop and phone, light and dark | Checked by eye |

Not tested with the real services: Gemini AI replies, sending real email (both were faked) and Google sign-in.

## 7. Remaining issues

- The light logo file shows the tagline as "D scover Your Future". The file was not changed.
- The backend issues listed in `BACKEND_GAPS.md` are still open.
- Five old files were removed: `App.css`, `ThemeToggle.jsx`, `ThemeContext.jsx`, `AccountPages.jsx` and `AuthPages.jsx`. Replace your whole `frontend` folder, do not copy over it.
