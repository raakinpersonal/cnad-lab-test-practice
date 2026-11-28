# CNAD Lab Test Practice Monolith

ET0745 lab test practice repo, built to mirror the Lab Test Briefing.

Monolith: one app.js holding Service1 (Members, /api/members) and Service2 (Events, /api/events).

## Run it (Task 1)

1. Copy .env.example to .env
2. npm install
3. node app.js
4. curl http://localhost:3000/health
5. curl http://localhost:3000/api/members
6. curl http://localhost:3000/api/events

Note: GET /api/events/1 currently returns 404 even though event 1 exists. Do not fix it in the monolith. That is the planted bug for Task 2, branch-2.
