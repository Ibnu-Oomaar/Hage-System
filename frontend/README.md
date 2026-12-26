# HAGE frontend

University and faculty guidance for students in Somaliland.
React, Vite, React Router, Redux Toolkit, Axios and Tailwind CSS. JavaScript only.

## Run it

1. Start the backend (port 4040).
2. In this folder:

```bash
cp .env.example .env    # Windows: copy .env.example .env
bun install             # or: npm install
bun run dev             # or: npm run dev
```

Open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `bun run dev` | Development server |
| `bun run build` | Production build into `dist/` |
| `bun run preview` | Serve the build locally |
| `bun run lint` | Check the code |

In production the web server must send every path to `index.html`, so that links such as `/about` open.

## Pages

| Who | Pages |
| --- | --- |
| Everyone | `/`, `/about`, `/how-it-works`, `/universities`, `/features`, `/faq`, `/contact`, plus `/departments`, `/faculties`, `/guidance` |
| Students | `/dashboard`, `/assessment`, `/recommendations`, `/compare`, `/saved-faculties`, `/career-advisors`, `/chat`, `/profile` |
| Administrators | `/admin/login`, then `/admin/dashboard` and the management screens |

Administrators and students sign in separately. An administrator can manage the whole catalog and all student
accounts. A student can only see and change their own account.

## Folders

```
src/
  components/   shared pieces (layout, navigation, forms, feedback, dashboard, charts)
  pages/        public, auth, user and admin screens
  layouts/      the frame around each group of pages
  redux/        admin, user and shared slices
  services/     Axios instance and API calls
  routes/       routes and access guards
  constants/    settings and fixed lists
  styles/       theme colours and global CSS
```

## Pictures

The page pictures are drawings in `src/components/art/`. To use your own photo instead, create
`public/images/`, put the file there and name it in `src/constants/photos.js`.

## Before you publish

- Set `VITE_CONTACT_EMAIL` or `VITE_CONTACT_PHONE`; until then the Contact page says none is published.
- Read `BACKEND_GAPS.md`. Some student features stay closed until the backend adds read-only routes.
