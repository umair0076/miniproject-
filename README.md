# University Management System

The Spring Boot application serves the frontend and provides the student API.

## Requirements

- Java 25 LTS
- Maven 3.6.3 or newer
- PostgreSQL 18 (or a compatible PostgreSQL release)
- Node.js 18 or newer and npm (for frontend development)

## Run locally

1. Install PostgreSQL and create the `university_db` database, for example with
   `createdb -U postgres university_db`.
2. Set `DB_USERNAME` and `DB_PASSWORD` for your PostgreSQL account. Optionally
   set `DB_URL` if PostgreSQL is not at
   `jdbc:postgresql://localhost:5432/university_db`. The schema is maintained by
   Spring Data JPA; `backend/database.sql` is also available for manual setup.
3. Run `mvn -f backend/pom.xml spring-boot:run` from the project root.
4. Open <http://localhost:8080> for the locally hosted application and API.

For frontend hot reload, run `npm install` and `npm run dev` from `frontend`,
then open <http://localhost:5173>. The Vite server proxies `/api` to Spring Boot
at port 8080. A plain static file server cannot proxy API requests.
The API supports listing, adding, and deleting students.
The landing page links to a demo sign-in and the student dashboard. Demo access
accepts any valid email and non-empty password in this browser session; it is
for preview only and does not provide real authentication.
The dashboard sidebar opens separate Overview, Students, Courses, Faculty, and
Attendance views. Courses, faculty, and attendance figures are illustrative;
student records are the data currently connected to the backend.

## Run with Docker

Copy `.env.example` to `.env`, set a private `DB_PASSWORD`, then run
`docker compose up --build` from the project root. Open <http://localhost:5173>.
Docker Compose starts PostgreSQL, the Spring API, and an Nginx-served frontend.

## Deploy the frontend with Vercel

The root `vercel.json` builds the Vite frontend, and `/api/*` is proxied through
a Vercel function to the Spring Boot student API. Set `BACKEND_API_URL` in the
Vercel project environment to the public origin of a separately hosted Spring
Boot backend (for example, `https://api.example.com`, without `/api`). The
backend must be able to reach its PostgreSQL database. The Vercel API proxy
returns HTTP 503 until `BACKEND_API_URL` is configured; it does not expose a
local backend or database to the public internet.
