# Voices Rising — Writing for Human Rights Among Teens in India

## 1. Project Description
Voices Rising is a platform dedicated to amplifying the voices of teenagers across India. It provides a safe, inspiring space for teens to write, reflect, and advocate for human rights issues that matter to them.

## 2. Tech Stack
- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router v7
- **Backend / Database:** Firebase Authentication (Google Sign-In) & Cloud Firestore (with persistent multi-tab offline cache via IndexedDB)
- **Editor & Rendering:** `react-simplemde-editor` (EasyMDE), `react-markdown` + `remark-gfm`
- **PWA:** Service worker (`public/sw.js`) and web manifest (`public/manifest.json`)

## 3. Features & Roles
- **Public:** Home page with featured articles, searchable/filterable/paginated All Articles page, Article Detail view with views counter and share/embed actions, and About page.
- **Pending User:** Users who sign in with Google automatically submit an access request awaiting admin approval.
- **Reader:** Approved users can like and comment on articles and apply to become a writer via `/reader`.
- **Writer:** Approved writers can create drafts, submit articles for approval, edit their articles, manage tags, and comment on articles via `/writer`.
- **Admin:** Full control over articles (approve/reject/publish/edit/delete), reader/writer roles, access requests, and writer applications via `/admin`.

## 4. Setup & Running Locally
1. Install Node.js (v18 or higher recommended).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure Firebase in `firebase-applet-config.json` (and deploy `firestore.rules` to your Firestore database).
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

## 5. Available Scripts
- `npm run dev` / `npm start` — Start the Vite dev server on port 3000.
- `npm run build` — Build the production bundle into `dist/`.
- `npm run preview` — Preview the production build locally.
- `npm run lint` — Run TypeScript typechecking (`tsc --noEmit`).
- `npm run clean` — Remove the `dist/` directory.

## 6. Project Structure
- `src/App.tsx` — Router and auth/role listener.
- `src/components/` — `Navbar`, `Footer`, `ErrorBoundary`.
- `src/pages/` — `Home`, `Articles`, `ArticleDetail`, `About`, `Login`, `ReaderDashboard`, `WriterDashboard`, `Admin`.
- `src/lib/` — `firebase.ts` (Firebase initialization & offline cache), `storage.ts` (Firestore hooks and mutations), `utils.ts`.
- `public/` — Static assets, PWA manifest, service worker, sitemap, and APK download.
- `firestore.rules` — Cloud Firestore security rules.
- `firebase-blueprint.json` — Collection schema reference.
