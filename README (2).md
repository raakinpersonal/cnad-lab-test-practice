# CNAD Lab Test Practice: Monolith to Microservices
A complete practice run of the ET0745 (CNAD) lab test format, built to mirror the teacher's Lab Test Briefing task by task.
It starts as one monolith app holding two services, and ends as three independent services with a bug fix and a new service merged back into master.

Read **CHEATSHEET.md** in this repo for the full theory, patterns, error table and test day checklist. This README is the map of the code itself.

## What this repo demonstrates, task by task
| Briefing task | In this repo | Proof it works |
|---|---|---|
| Task 1: Clone and run the monolith | Root app.js, Member and Event code in one file, port 3000 | Health, members and events curls in the Task 1 section below |
| Task 2: Refactor on master | member-service/ and event-service/, each with app.js, routes, .env, package.json | Both services run at the same time on 3000 and 3001 |
| Task 2: Bug fix on branch 2 | GET /api/events/:id returned 404 for every id, fixed with parseInt on branch-2 | events/1 returns the event on branch-2 and on master after merging |
| Task 3: New service on branch 3 | ticket-service/, port 3002, full CRUD plus query filtering | Query curls return only matching tickets |
| Task 4: Theory | CHEATSHEET.md, Section 10 | Model answers for Lab 2 Q1 and Lab 3 Q1 to Q6, plus Lab 1 questions |
| Task 5: Merge and verify | branch-2 and branch-3 merged into master, final curl set run from master | The 9-point verification in the Task 5 section below |

## Repo structure
```
cnad-lab-test-practice/
  app.js                  The original monolith (Task 1), Service1 and Service2 in one file
  package.json            Monolith dependencies: express, dotenv
  .env.example            PORT and SERVICE_NAME template for the monolith
  member-service/         Service1, port 3000
    app.js                Skeleton: dotenv, json, logger, health, mounts the router
    routes/members.js     GET all, POST with name and email validation
    .env                  PORT=3000, SERVICE_NAME=member-service-v1 (not committed, recreate from this README)
  event-service/          Service2, port 3001
    app.js                Same skeleton, mounts /api/events
    routes/events.js      GET all, GET by id, POST with title and price validation
    .env                  PORT=3001, SERVICE_NAME=event-service-v1 (not committed)
  ticket-service/         Service3, added on branch-3, port 3002
    app.js                Same skeleton, mounts /api/tickets
    routes/tickets.js     GET all with query filtering, GET by id, POST, PUT, DELETE
    .env                  PORT=3002, SERVICE_NAME=ticket-service-v1 (not committed)
  CHEATSHEET.md           Full lab test cheatsheet
  README.md               This file
```
Every service has its own package.json and needs its own `npm install`. node_modules and .env are never committed, they are in each service's .gitignore.

## How to run everything
Each service needs its .env recreated first, because .env is not in Git. Contents are listed in the structure above.
Open one terminal per service:
```bash
cd member-service
npm install
node app.js
```
```bash
cd event-service
npm install
node app.js
```
```bash
cd ticket-service
npm install
node app.js
```
To run the original monolith instead, from the repo root: `cp .env.example .env`, then `npm install`, then `node app.js`. Do not run the monolith and member-service at the same time, both default to port 3000 and the second one crashes with EADDRINUSE.

## Endpoints
Member Service, http://localhost:3000
| Method and path | Result |
|---|---|
| GET /health | 200, status UP and service name |
| GET /api/members | 200, all members |
| POST /api/members, body name and email | 201 created, 400 if a field is missing |

Event Service, http://localhost:3001
| Method and path | Result |
|---|---|
| GET /health | 200 |
| GET /api/events | 200, all events |
| GET /api/events/1 | 200, one event. On the original master this returned 404 for every id, see the bug note below |
| GET /api/events/99 | 404, Event not found |
| POST /api/events, body title, price, category | 201 created, 400 if title or price is missing, or price is not a positive number |

Ticket Service, http://localhost:3002
| Method and path | Result |
|---|---|
| GET /health | 200 |
| GET /api/tickets | 200, all tickets |
| GET /api/tickets?eventId=1 | 200, only tickets for event 1 |
| GET /api/tickets?eventId=1&status=booked | 200, filters combine |
| GET /api/tickets/1 | 200, one ticket, 404 if missing |
| POST /api/tickets, body eventId, buyerName, status, price | 201 created, 400 on missing or invalid fields |
| PUT /api/tickets/1, all fields | 200 updated, 404 if missing, 400 if any field is missing or invalid |
| DELETE /api/tickets/1 | 204 No Content, 404 if missing |

## Verification curl sets
Task 1, monolith on port 3000:
```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/members
curl http://localhost:3000/api/events
curl -X POST http://localhost:3000/api/members -H "Content-Type: application/json" -d '{"name": "Celine", "email": "celine@sp.edu.sg"}'
```
Task 5, final state on master, all three services running:
```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/members
curl http://localhost:3001/health
curl http://localhost:3001/api/events
curl http://localhost:3001/api/events/1
curl http://localhost:3001/api/events/99
curl http://localhost:3002/health
curl http://localhost:3002/api/tickets
curl "http://localhost:3002/api/tickets?eventId=1&status=booked"
```
Expected: three health replies with three different service names, events/1 returns Coding Night, events/99 returns Event not found, the ticket query returns only Aisha's booked ticket. Restarting a service resets its in memory data to the starting records, that is normal for these labs.

## The bug, and the branch story
The monolith's GET event by id compared a number to a string:
```js
events.find(e => e.id === req.params.id)
```
req.params.id is always a string, e.id is a number, and === compares type as well as value, so the find never matched and every id returned 404, while GET all kept working. That combination, list works, single item always 404, is the fingerprint of this bug.
The fix, made only on branch-2: `events.find(e => e.id === parseInt(req.params.id))`.

Git history of this repo, newest last in `git log --oneline` order reversed:
1. Initial commit: monolith with Member and Event services (Task 1)
2. Refactored monolith into Member and Event services, on master (Task 2)
3. Fixed GET event by id bug with parseInt, on branch-2 (Task 2)
4. Added Ticket Service with query filtering, on branch-3, branched from master (Task 3)
5. Merge branch 'branch-3' into master, after merging branch-2 (Task 5)

## How to reuse this in the real test
The test will use different service names, ports and fields. The patterns do not change:
1. Find the pattern you need in CHEATSHEET.md, Sections 2 to 6.
2. Copy the shape from the matching service here, then swap the resource name, the mount path, the port and the fields.
3. Convert monolith routes with the two-change rule: app becomes router, full paths shrink to / and /:id.
4. parseInt every id and every numeric query value.
5. Verify each step with one curl before moving on.
If something breaks, CHEATSHEET.md Section 9 is an error table keyed by the exact error message.
