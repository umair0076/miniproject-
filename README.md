# University Management System

The Spring Boot application serves the frontend and provides the student API.

## Requirements

- Java 17 or newer
- Maven 3.6.3 or newer
- MySQL
- Node.js 18 or newer and npm (for frontend development)

## Run locally

1. Create the database by running `backend/database.sql` in MySQL.
2. Set `DB_USERNAME` and `DB_PASSWORD` for your MySQL account. Optionally set
   `DB_URL` if the database is not at `jdbc:mysql://localhost:3306/university_db`.
3. In one terminal, run `mvn spring-boot:run` from `backend`.
4. In another terminal, run `npm install` and `npm run dev` from `frontend`.
5. Open <http://localhost:5173>.

The Vite development server proxies `/api` requests to Spring Boot at port 8080.
The API supports listing, adding, and deleting students.

## Run with Docker

Copy `.env.example` to `.env`, set a private `DB_ROOT_PASSWORD`, then run
`docker compose up --build` from the project root. Open <http://localhost:5173>.
Docker Compose starts MySQL, the Spring API, and an Nginx-served frontend.
