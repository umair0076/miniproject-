# UniSphere — University Management System

UniSphere brings student records and campus operations into one web workspace. Its interface includes an animated background, persistent light/dark themes, a cursor-following highlight, and subtle 3D card tilt.

> **Demo notice:** Sign-in is a local preview only. It accepts any valid email and non-empty password; it does not authenticate users or protect data.

## Features

- **Student directory:** list, add, search, and delete student records.
- **Dashboard views:** overview, students, courses, faculty, and attendance.
- **Visual controls:** switch between dark and light mode; the choice is saved in this browser.
- **Pointer effects:** moving a mouse adds a theme-colored highlight and tilts selected cards. Touch devices are unaffected.
- **Responsive layout:** landing page, demo sign-in, and dashboard adapt to smaller screens.

The student directory is connected to the backend. Course, faculty, and attendance figures are illustrative demo content.

## Technology

- **Frontend:** HTML, CSS, JavaScript, and Vite
- **Backend:** Java 25, Spring Boot, Spring Data JPA, and Bean Validation
- **Database:** PostgreSQL 18 (or a compatible release)
- **Local orchestration:** Docker Compose

## Run with Docker Compose

This is the quickest way to start the frontend, API, and database together:

1. Copy `.env.example` to `.env`.
2. Change `DB_PASSWORD` to a private local password.
3. From the repository root, run:

   ```sh
   docker compose up --build
   ```

4. Open <http://localhost:5173>.

Stop the services with `Ctrl+C`; run `docker compose down` to stop and remove the containers. The PostgreSQL data is kept in the `postgres_data` volume.

## Run for development

### 1. Start PostgreSQL

Create a database named `university_db` and note the username and password. For example:

```sh
createdb -U postgres university_db
```

The JPA configuration updates the schema automatically. `backend/database.sql` is also available for manual setup.

### 2. Start the Spring Boot API

Set the connection settings in your shell, then start Spring Boot from the repository root:

```sh
export DB_URL=jdbc:postgresql://localhost:5432/university_db
export DB_USERNAME=postgres
export DB_PASSWORD=your-local-password
mvn -f backend/pom.xml spring-boot:run
```

The API listens on <http://localhost:8080>.

### 3. Start the Vite frontend

In another terminal:

```sh
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api` requests to the Spring Boot service on port `8080`; keep the backend running while using the frontend.

## Student API

The current backend resource is `/api/students`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/students` | List students |
| `POST` | `/api/students` | Add a student |
| `DELETE` | `/api/students/{id}` | Delete a student |

Example request body:

```json
{
  "name": "Alex Morgan",
  "rollNumber": "CS-1024",
  "branch": "Computer Science"
}
```

The API validates required fields and rejects duplicate roll numbers. Student records are stored in PostgreSQL.

## Deploy with Railway and Vercel

The intended production split is **Spring Boot + PostgreSQL on Railway** and
the **Vite frontend on Vercel**. Vercel's `/api/*` function proxies student
requests to the Railway backend, so the browser uses the same-origin API path
and does not need CORS configuration.

### 1. Deploy Spring Boot and PostgreSQL on Railway

1. Create a Railway project and add a PostgreSQL service named `Postgres`.
2. Add a service from this GitHub repository. Set its source root to the
   repository root, select the Dockerfile builder, and set the Dockerfile path
   to `backend/Dockerfile`.
3. Add these variables to the backend service, using Railway variable
   references to the `Postgres` service:

   ```text
   DB_URL=jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}
   DB_USERNAME=${{Postgres.PGUSER}}
   DB_PASSWORD=${{Postgres.PGPASSWORD}}
   ```

   Spring Boot listens on Railway's injected `PORT` (and defaults to `8080`
   for local and Docker Compose runs).
4. Deploy the backend, then generate a public domain for the backend service.
   Keep PostgreSQL private; only the backend needs database access.
5. Check `https://<your-backend-domain>/api/students` returns a response.

### 2. Deploy the frontend on Vercel

1. Import the repository into Vercel with the repository root as the project
   root. The root `vercel.json` sets the frontend install, build, and output
   paths.
2. Set this environment variable for the Vercel project:

   ```text
   BACKEND_API_URL=https://<your-backend-domain>
   ```

   Use the Railway backend's public origin without a trailing `/api` path.
3. Deploy the Vercel project and test its `/api/students` route.

The Vercel function returns HTTP `503` until `BACKEND_API_URL` is configured.
It only proxies the student routes (`GET`, `POST`, and `DELETE`). The
`.vercelignore` file excludes the backend source and local Docker files from
the Vercel build context.

## Project layout

```text
.
├── api/                    # Vercel API proxy
├── backend/                # Spring Boot application and SQL schema
├── frontend/               # Vite application
├── docker-compose.yml      # Local database, API, and frontend services
└── vercel.json             # Vercel frontend build configuration
```
