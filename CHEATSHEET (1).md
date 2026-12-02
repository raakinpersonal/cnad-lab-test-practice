# ET0745 (CNAD) Lab Test: Full Cheatsheet
Test: Thu 3 Dec 2026, 90 minutes, individual. Based on Labs 1 to 3 and the teacher's Lab Test Briefing.
Companion file: README.md in the same repo explains the practice project that demonstrates everything below.
Version 2, reorganised 2 Dec 2026: contents list at the top, a full query implementation section, a complete curl formats section, and a master bug catalogue (Section 12) holding every bug from the labs, Mock 1, Mock 2 and the sample run, each with its fix.

## Contents
- Section 0: The whole test in one view
- Section 1: Setup pattern (Lab 1), used for every new service
- Section 2: The app.js skeleton (Lab 1)
- Section 3: Splitting a monolith (Task 2 core skill)
- Section 4: Route patterns (Labs 2 and 3), with status codes
- Section 5: The types rule: strings, numbers and typeof
- Section 6: Validation: the two layers
- Section 7: Query implementation, in full (Task 3)
- Section 8: API key security (Lab 2)
- Section 9: Correlation ID and observability (Lab 3)
- Section 10: Git workflow (Tasks 1, 2, 3 and 5)
- Section 11: Curl command formats, complete
- Section 12: Every bug it could be, and how to fix it
- Section 13: Theory model answers (Task 4)
- Section 14: Test day checklist

## 0. The whole test in one view
| Task | What it wants | Where the pattern lives |
|---|---|---|
| Task 1: Env Setup | Accept the GitHub Classroom assignment, clone your unique repo, run the given monolith, show it working | Lab 1 setup |
| Task 2: Refactor | On master, split the monolith into Service1 and Service2, each with its own app.js and routes. Then fix a bug on branch 2 and push branch 2 | Labs 1 to 3 |
| Task 3: Add service | Create Service3 on branch 3, with a Query implementation (sample code given in the test), push branch 3 | Labs 2 and 3 |
| Task 4: Theory | 2 questions, answered in your own words | Lab question sheets |
| Task 5: Verify | Merge branch 2 and branch 3 into master, run everything, show it working with curl or Postman | Git workflow |

90 minute budget: Task 1: 10 min. Task 2 refactor: 25 min. Bug fix: 10 min. Task 3: 20 min. Task 4: 10 min. Task 5: 10 min. Buffer: 5 min.

Golden rules:
- Always know which folder your terminal is in. Check with `pwd` before npm or node commands.
- `npm install` with no names installs nothing new. Always `npm install express dotenv`.
- A running server never picks up file changes. After editing code, Ctrl + C and run `node app.js` again.
- Save every file with Ctrl + S before running it.
- Commit working code before starting the next risky step.

## 1. Setup pattern (Lab 1), used for every new service
```bash
mkdir -p service-name/routes
cd service-name
npm init -y
npm install express dotenv
touch app.js .env .gitignore routes/<resource>.js
code app.js routes/<resource>.js .env .gitignore
```
What each setup command does:
- `mkdir -p a/b` creates folder a and folder b inside it in one command. Safe to run twice, no error if they already exist.
- `npm init -y` creates package.json with default answers, no questions asked.
- `npm install express dotenv` downloads the packages into node_modules and records them under dependencies in package.json. express builds the server and routes. dotenv loads .env into process.env.
- Cloning a repo never includes node_modules, that is why the first `node app.js` after a clone fails with MODULE_NOT_FOUND until you run `npm install`.

.env file, one per service, only the values change:
```
PORT=3000
SERVICE_NAME=service-name-v1
```
.gitignore file, identical in every service:
```
node_modules/
.env
```
Why: node_modules can always be rebuilt with npm install, so it is never committed. .env can hold secrets, for example API_SECRET in Lab 2, so it is never committed. After `git add .`, run `git status` and confirm no .env and no node_modules files are staged. Their absence proves .gitignore works.

## 2. The app.js skeleton (Lab 1), identical for every service
```js
require('dotenv').config();
const express = require('express');
const resourceRoutes = require('./routes/<resource>');
const app = express();
const port = process.env.PORT || 3000;
app.use(express.json());
app.use((req, res, next) => { console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`); next(); });
app.get('/health', (req, res) => { res.status(200).json({ status: 'UP', service: process.env.SERVICE_NAME }); });
app.use('/api/<resource>', resourceRoutes);
app.listen(port, () => { console.log(`${process.env.SERVICE_NAME} running on http://localhost:${port}`); });
```
Only 3 things change per service: the routes file imported, the mount path, and the default port.
Line by line:
- `require('dotenv').config()` loads .env, so process.env.PORT and process.env.SERVICE_NAME work.
- `app.use(express.json())` lets the server read JSON bodies. Without it, req.body is undefined and every POST fails validation.
- The logger middleware prints method and URL for every request, then `next()` passes the request on. Middleware that never calls next() hangs every request.
- `/health` is the proof-of-life route. It returns 200 and the service name from .env, so you can prove which service answered.
- `app.use('/api/<resource>', resourceRoutes)` mounts the router. The prefix lives here, in one place only.
- Middleware order matters: express.json() and the logger come before the routes, or the routes never benefit from them.

## 3. Splitting a monolith (Task 2 core skill)
How to know where to cut:
1. Group routes by the noun after /api/. /api/members is one service, /api/events is another.
2. Data moves with its routes. The members array moves with member routes, the events array with event routes. A handler never touches both arrays in Labs 1 to 3, so the cut is clean.
3. Validation moves with its resource. Title and price checks belong to events, name and email checks belong to members.
4. Shared setup is not split, it is copied. dotenv, express, json, logger, health and listen go into every service's app.js.
5. Comment headers in the monolith, like Service 1 and Service 2, confirm the grouping.

Router conversion, the most common crash in this test:
In the monolith:
```js
app.get('/api/events', (req, res) => { ... });
app.get('/api/events/:id', (req, res) => { ... });
```
In routes/events.js it must become:
```js
const express = require('express');
const router = express.Router();
// data array here
router.get('/', (req, res) => { ... });
router.get('/:id', (req, res) => { ... });
module.exports = router;
```
Two changes per route: `app.` becomes `router.`, and the path shrinks, /api/events becomes /, /api/events/:id becomes /:id.
Why: app.js adds the prefix back when mounting, `app.use('/api/events', eventRoutes)`. Full path = mount prefix + router path.
If you paste monolith code into a routes file unchanged, you get `ReferenceError: app is not defined`, because a routes file has no app, only a router.
The brackets matter: it is `express.Router()` with the brackets. Without them you get the factory itself, and `router.get is not a function` (see Section 12).

## 4. Route patterns (Labs 2 and 3)
Generic routes file, swap the resource name, fields and data. This version assumes numeric ids; if the seed data uses string ids like "u-100", use the string variant in Section 5 instead.
```js
const express = require('express');
const router = express.Router();

let items = [
  { id: 1, name: 'Example 1', price: 10 },
  { id: 2, name: 'Example 2', price: 5 }
];

// GET all, with optional query filtering (Task 3 pattern, full version in Section 7)
router.get('/', (req, res) => {
  let result = items;
  if (req.query.name) result = result.filter(i => i.name === req.query.name);
  if (req.query.price) result = result.filter(i => i.price === parseInt(req.query.price));
  res.json(result);
});

// GET one by id
router.get('/:id', (req, res) => {
  const item = items.find(i => i.id === parseInt(req.params.id));
  if (!item) return res.status(404).json({ message: 'Item not found' });
  res.json(item);
});

// POST create
router.post('/', (req, res) => {
  const { name, price } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and Price are required' });
  if (typeof price !== 'number' || price <= 0) return res.status(400).json({ error: 'Price must be a positive number' });
  const newItem = { id: items.length + 1, name, price };
  items.push(newItem);
  res.status(201).json(newItem);
});

// PUT full update (Lab 3)
router.put('/:id', (req, res) => {
  const item = items.find(i => i.id === parseInt(req.params.id));
  if (!item) return res.status(404).json({ message: 'Item not found' });
  const { name, price } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'All fields are required for PUT' });
  if (typeof price !== 'number' || price <= 0) return res.status(400).json({ error: 'Price must be a positive number' });
  item.name = name; item.price = price;
  res.json(item);
});

// DELETE (Lab 3)
router.delete('/:id', (req, res) => {
  const index = items.findIndex(i => i.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ message: 'Item not found' });
  items.splice(index, 1);
  res.status(204).send();
});

module.exports = router;
```
Key points inside these patterns:
- POST order: read body, check required fields (400), check types and ranges (400), create, push, return 201.
- PUT order: find first (404 if missing), then validate all fields again (400), then overwrite, return 200. Validating before finding, or skipping validation, are both marked wrong.
- DELETE uses findIndex and splice. index -1 means not found. Success is 204, No Content, so `.send()` with no body.
- Every field your handler uses must be destructured in that handler first. Using a field you never destructured is a ReferenceError and a 500 (see Section 12).
- Length-based ids have a weakness: `id: items.length + 1` hands out an id a surviving item already holds, once a DELETE has shrunk the array and a POST follows. Fine for the labs' scope, but recognise a duplicate id when you see one.

Status codes:
| Code | Meaning | Used for |
|---|---|---|
| 200 | OK | GET success, PUT success, health |
| 201 | Created | POST success, a new resource was made. Not 200, because something new exists |
| 204 | No Content | DELETE success, nothing to return |
| 400 | Bad Request | Missing fields, wrong types, invalid values. Client error, never 500 for bad input |
| 403 | Forbidden | API key missing or wrong (Lab 2) |
| 404 | Not Found | Id does not exist |
| 500 | Internal Server Error | The server's own code crashed on the request. The real reason is always in the server terminal |

## 5. The types rule: strings, numbers and typeof
The single rule underneath half the bugs in Section 12:
- Values from the URL are always strings. That means req.params.id and everything in req.query.
- Values from a JSON body keep the types the client sent. `"guests": 60` arrives as the number 60. `"guests": "60"` arrives as a string.
- So: convert URL values when the stored data is numeric (parseInt). Check body values with typeof. Never parseInt a body field, and never typeof-check a URL value.

Numeric ids (Labs 1 to 3 and the mocks): stored ids are numbers, URL values are strings, and `===` checks value and type, so `"1" === 1` is false and find returns nothing. Symptom: GET all works, GET by id always 404. Fix: `parseInt(req.params.id)` in find and findIndex.

String ids (the sample test): some systems store ids as strings, "u-100", "p-100". Look at the seed data before writing any lookup.
- parseInt("u-100") is NaN. Nothing equals NaN, not even NaN, so find never matches and GET by id returns your JSON 404 forever, even for ids that exist.
- For string ids, compare directly, in GET by id, PUT, DELETE and query filters:
```js
const user = users.find(u => u.id === req.params.id);
```

typeof, and != vs !==:
- typeof returns a word as a string: 'number', 'string', 'undefined'. That is why the check compares against 'number' in quotes: `typeof price !== 'number'`.
- `typeof price != 'number'` behaves identically to `!==` here, because both sides are always strings and there is nothing to convert.
- Keep !== and === as the habit anyway. Loose equality converts types before comparing: `"1" == 1` is true, `"1" === 1` is false. That silent conversion is the same species as the string id traps.

The two 404s: diagnose before opening code:
- HTML page saying `Cannot GET /api/users/u-100`: Express's built-in answer when NO route matches. The route does not exist, is not mounted, or the running server predates it.
- JSON like `{"message":"User not found"}`: your route exists and ran, and the handler itself decided not found. The lookup logic is the problem, not the routing.

## 6. Validation: the two layers
Every POST and PUT validation in Labs 2 and 3 has the same two layers:
```js
if (!name || !price) return res.status(400).json({ error: 'Name and price required' });
if (typeof price !== 'number' || price <= 0) return res.status(400).json({ error: 'Price must be a positive number' });
```
- Layer 1, presence: `!price` is true for missing, 0, and empty string. It catches absence, and 0 as a side effect.
- Layer 2, type and range: catches what layer 1 cannot. -5 is present and truthy, so it passes layer 1. Only layer 2 stops it. A string price like "lol" (sent quoted, as valid JSON) also passes layer 1 and dies at layer 2.
- A route that exists and runs but has only layer 1 accepts negative prices and string prices. That was the sample test's planted bug: POST /api/products created a product with price -5. A bug is not always wrong code; sometimes it is a missing check.
- price < 0 vs price <= 0: with layer 1 present, 0 already dies at layer 1, so both behave the same in the full pattern. <= 0 keeps layer 2 safe standing alone, which is why the sheets write it that way.
- Swap in the field and the range for other services: guests must be a positive number, rating must be a number from 1 to 5 (`typeof rating !== 'number' || rating < 1 || rating > 5`), quantity must be a positive number.

## 7. Query implementation, in full (Task 3)
What it is: everything after the ? in a URL is the query string. Express collects it into req.query, one property per key, and every value is a string. Query filtering means: return only the items in the list whose fields match the values given.

The implementation. This is the GET all route, upgraded:
```js
router.get('/', (req, res) => {
  const { venueId, rating } = req.query;
  let result = reviews;
  if (venueId) {
    result = result.filter(r => r.venueId === parseInt(venueId));
  }
  if (rating) {
    result = result.filter(r => r.rating === parseInt(rating));
  }
  res.json(result);
});
```
How it works, step by step:
1. `result` starts as the full list. Filtering only ever narrows a copy of the list; the stored array is untouched.
2. Each `if` runs only when that key was actually sent. No query at all: both ifs skip, and the full list comes back. That is why one handler serves both plain GET all and filtered GET.
3. Two filters sent together narrow twice, so the result is the intersection: items matching the first AND the second.
4. Comparisons follow the types rule from Section 5. The query value is always a string. If the stored field is a number (venueId, rating, productId in the mocks), parseInt the query value. If the stored field is a string (userId "u-100" in the sample), compare directly with no parseInt.

The rules that decide whether it works at all:
- The query version REPLACES the plain GET all. It is not an extra route beside it. Two GET '/' handlers means the first one registered wins and the filters never run.
- Filtering belongs only on GET all. It is the only route that returns a list. GET by id, POST, PUT and DELETE act on one named item and never filter.
- In the real test, sample code for this is given in the paper. Paste it in as the GET '/' handler, then adapt the field names and the comparisons to that service's data.
- In curl, quote any URL containing ? or &, or the shell cuts the command at the & and the second filter never reaches the server.

How to verify it, by counts (the sample's numbers):
```bash
curl http://localhost:3002/api/reviews
# all 3
curl "http://localhost:3002/api/reviews?venueId=1"
# 2, only venueId 1
curl "http://localhost:3002/api/reviews?venueId=1&rating=5"
# 1, both conditions
curl "http://localhost:3002/api/reviews?rating=5"
# 2, rating alone
```
If the counts do not shrink as filters are added, the handler answering is the plain one: you have two GET '/' routes, or the server was not restarted after the edit.

## 8. API key security (Lab 2)
Add to the service .env: `API_SECRET=your-secret-key`
Middleware, checks the x-api-key header before the handler runs:
```js
const checkApiKey = (req, res, next) => {
  const apiKey = req.header('x-api-key');
  if (apiKey !== process.env.API_SECRET) {
    return res.status(403).json({ error: 'Forbidden: Invalid API Key' });
  }
  next();
};
```
Apply it to POST only, GET stays public, as in Lab 2:
```js
router.post('/', checkApiKey, (req, res) => { ... });
```
The middleware must live in, or be imported into, the file that uses it. If the route moves into routes/products.js during a refactor and checkApiKey stays behind in app.js, the routes file cannot see it (see Section 12).
Test it:
```bash
curl -X POST http://localhost:3001/api/products -H "Content-Type: application/json" -d '{"name": "Test", "price": 10}'
# expect 403 without the header
curl -X POST http://localhost:3001/api/products -H "Content-Type: application/json" -H "x-api-key: your-secret-key" -d '{"name": "Test", "price": 10}'
# expect 201 with the header
```

## 9. Correlation ID and observability (Lab 3)
middleware/logger.js:
```js
const crypto = require('crypto');
const logger = (req, res, next) => {
  req.requestId = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  console.log(`[${req.requestId}] ${req.method} ${req.url}`);
  next();
};
module.exports = logger;
```
In app.js, use it before the routes: `app.use(logger);` after requiring it.
What it does: every request gets one unique ID. The ID is stored on req, sent back in the X-Request-Id response header, and printed in every log line for that request, so one request can be followed across services.

## 10. Git workflow (Tasks 1, 2, 3 and 5)
Config, once per machine (Windows and the VM are separate machines, each needs it):
```bash
git config --global user.name "Raakin Manjur"
git config --global user.email "<email your GitHub account uses>"
git config --global --list
```
Clone (Task 1):
```bash
git clone <repo-url>
# if a folder with that name already exists: git clone <repo-url> <different-folder-name>
cd <repo-folder>
npm install
node app.js
```
The real test vs a self-made repo:
- A GitHub Classroom repo is created for you when you accept the assignment, and `git clone` wires origin automatically. After cloning, run `git remote -v`: both lines should show your assignment repo. If they do, every push in the test lands with no setup.
- A folder you made yourself with `git init` has no origin at all. Push fails with `'origin' does not appear to be a git repository`, because there is no destination, not because push is broken. That was the Mock 2 push failure.

Daily commands and what they actually do:
- `git status` shows your branch, staged files (green) and unstaged or untracked files (red).
- `git add .` stages everything in the current folder, respecting .gitignore.
- `git commit -m "message"` saves a snapshot of staged files into history, locally only.
- `git push origin master` uploads master's commits to GitHub.
- `git branch` lists local branches, star marks the one you are on.
- `git branch -a` lists all: local branches plus remotes/origin/... records of what GitHub has.
- `git log --oneline` shows history, newest first, with branch labels. The flag is --oneline; --online is not a flag and errors.
- `git status` showing `../` as the untracked entry means you are standing inside the untracked folder (for example inside the new service folder). Git reports paths relative to where you stand. `cd ..` back to the repo root, then add and commit.

Task 2 branch flow:
```bash
git checkout master
git add .
git commit -m "Refactored monolith into Service1 and Service2"
git push origin master
git checkout -b branch-2
# fix the bug, save, restart the service, verify with curl
git add .
git commit -m "Fixed bug"
git push -u origin branch-2
```
`git checkout -b name` creates a branch and switches to it in one command. `-u` on the first push of a new branch creates it on GitHub and links the local branch to it. After that, plain `git push` works.
Branch names are exact. A typo on push gives `src refspec ... does not match any`. Copy the name from `git branch` instead of retyping it.

Task 3 branch flow: branch 3 starts from master, NOT from branch 2.
```bash
git checkout master
git checkout -b branch-3
# build Service3, verify with curl
git add .
git commit -m "Added Service3 with query implementation"
git push -u origin branch-3
```
Why from master: branch 2 and branch 3 are separate jobs. Branching from branch 2 would smuggle the bug fix into branch 3, and the Task 5 merge story breaks. The proof it was done right shows in `git log --oneline --all`: branch-3's first commit sits on the refactor commit, not on the bug fix commit.

Task 5 merge flow:
```bash
git checkout master
git merge branch-2
git merge branch-3
git log --oneline
git push origin master
```
Merge copies a branch's commits into the branch you are standing on. Merging branch-2 first can fast-forward (master simply moves, no merge commit); branch-3 then produces a merge commit. Both are normal. If an editor opens asking for a merge commit message, the merge already worked. On this VM the editor is nano: press Ctrl + X, then Y, then Enter, to accept the default message. Conflicts are unlikely when branches touched different files or different lines.

## 11. Curl command formats, complete
Anatomy of every curl below: `curl` runs the request. `-X METHOD` sets the method (plain curl with no -X is a GET). The URL is where it goes. `-H "Content-Type: application/json"` declares the body format; POST and PUT need it. `-d '{...}'` is the body, in single quotes. `-i` shows the status line and headers in the reply.

Run each service in its own terminal, `node app.js` inside its folder, and run all curls from one separate terminal that runs no server.

Health check. Expect 200 and the service name from its .env:
```bash
curl http://localhost:3001/health
```

GET all. Expect 200 and the full list:
```bash
curl http://localhost:3001/api/products
```

GET one by id. Numeric id and string id forms; expect 200 and the single item:
```bash
curl http://localhost:3001/api/products/1
curl http://localhost:3002/api/users/u-100
```

GET a missing id. Expect 404 with your JSON not-found message. If you get an HTML page instead, the route does not exist (Section 5, the two 404s):
```bash
curl http://localhost:3001/api/products/99
```

GET with one query filter. Quote the URL. Expect only the matching items:
```bash
curl "http://localhost:3002/api/reviews?venueId=1"
```

GET with two query filters. Expect the intersection, a smaller set than either filter alone:
```bash
curl "http://localhost:3002/api/reviews?venueId=1&rating=5"
```

POST create, valid data. Expect 201 and the created item with its server-assigned id. Note there is no id in the URL; POST to /api/products/1 is a 404, because creating never names an id:
```bash
curl -X POST http://localhost:3001/api/products -H "Content-Type: application/json" -d '{"name": "Mouse", "price": 25.5, "category": "Electronics"}'
```

POST with a missing field. Expect 400 from validation layer 1:
```bash
curl -X POST http://localhost:3001/api/products -H "Content-Type: application/json" -d '{"name": "NoPrice"}'
```

POST with a wrong-typed or out-of-range value. Expect 400 from validation layer 2. The bad value is sent as proper JSON on purpose: a string is quoted, a negative number is a number:
```bash
curl -X POST http://localhost:3001/api/products -H "Content-Type: application/json" -d '{"name": "Bad", "price": -5, "category": "Electronics"}'
curl -X POST http://localhost:3001/api/products -H "Content-Type: application/json" -d '{"name": "Bad", "price": "lol", "category": "Electronics"}'
```

POST with the API key header (Lab 2 pattern). Expect 403 without the second -H, 201 with it:
```bash
curl -X POST http://localhost:3001/api/products -H "Content-Type: application/json" -H "x-api-key: your-secret-key" -d '{"name": "Test", "price": 10}'
```

PUT full update. Expect 200 and the updated item. The id is in the URL, all fields are in the body:
```bash
curl -X PUT http://localhost:3001/api/products/1 -H "Content-Type: application/json" -d '{"name": "Laptop Pro", "price": 899.99, "category": "Electronics"}'
```

PUT to a missing id. Expect 404, because existence is checked before validation:
```bash
curl -X PUT http://localhost:3001/api/products/99 -H "Content-Type: application/json" -d '{"name": "Ghost", "price": 10, "category": "Electronics"}'
```

DELETE. Use -i because 204 has no body; the proof is the status line `HTTP/1.1 204 No Content`:
```bash
curl -i -X DELETE http://localhost:3001/api/products/1
```

GET after DELETE. Expect 404. This pair, 204 then 404, is the full proof a delete worked:
```bash
curl http://localhost:3001/api/products/1
```

Curl traps that are not server bugs:
- A body value left unquoted, `"price": lol`, makes the whole body invalid JSON. body-parser rejects it with an HTML SyntaxError page before your handler runs. Strings in the -d body always wear quotes.
- An unclosed quote in a long curl leaves the shell sitting at a `>` continuation prompt. Ctrl + C escapes it. One-line curls avoid the trap entirely.
- An unquoted URL with & in it gets cut by the shell at the &, so later filters never arrive. Quote every URL with ? or &.

Postman alternative: same URLs and methods. Body set to raw and JSON, per request tab; that setting is per tab, and a body left on Text is never parsed (Section 12). Environment variables can hold values like baseUrl or ids between requests.

## 12. Every bug it could be, and how to fix it
Organised by where the fault lives. Find your symptom, apply the fix, restart the service, retest.

Routing and structure:
| Symptom | Cause | Fix |
|---|---|---|
| GET all works, GET by id always 404 with your JSON message, ids are numbers | req.params.id is a string, stored ids are numbers, === never matches | parseInt(req.params.id) in find and findIndex |
| GET by id always 404 with your JSON message, ids look like "u-100" | parseInt used on string ids; parseInt("u-100") is NaN and nothing equals NaN | Compare directly: `u.id === req.params.id` |
| HTML page: Cannot GET /api/users/u-100 | No route matches: route missing, not mounted, or server predates the edit | Check the route exists, check the app.use mount line, restart the service |
| URLs only work at /api/products/api/products | Full monolith paths left inside the router file | Inside routes files, paths are only / and /:id; the prefix lives in the mount |
| ReferenceError: app is not defined, in a routes file | Monolith code pasted unchanged, app.get in a file that has no app | app. becomes router., paths stripped (Section 3) |
| ReferenceError: use is not defined, at the mount line | Mount typed as bare `use(...)` | `app.use('/api/products', productRoutes);` |
| TypeError: router.get is not a function | `express.Router` written without the brackets; you got the factory, not a router | `const router = express.Router();` |
| API key check does nothing, or the name is not defined, after a refactor | checkApiKey left in app.js while its route moved into the routes file | Define the middleware in, or import it into, the file that uses it |
| POST to /api/products/1 returns 404 Cannot POST | An id was put in a POST URL | POST goes to /api/products with no id; the server assigns the id |

Validation:
| Symptom | Cause | Fix |
|---|---|---|
| PUT returns 400 for completely valid data (Mock 2's planted bug) | typeof checked against the wrong word: `typeof guests !== 'string'` rejects every number | Change 'string' to 'number': `typeof guests !== 'number'` |
| POST creates a product with price -5, returns 201 (the sample's planted bug) | Only the presence layer exists; -5 is truthy and walks through | Add layer 2: `if (typeof price !== 'number' \|\| price <= 0)` return 400 |
| POST accepts price sent as a string | Same missing layer 2 | Same fix; layer 2 is the only place types are checked |
| PUT happily overwrites a record with missing or bad fields | PUT validation skipped or thinned | PUT re-validates every field after the 404 check, same two layers as POST |
| POST returns 500 on valid data | A field is used in the handler but never destructured, e.g. comment: ReferenceError in the server terminal | Destructure every field the handler uses, in that handler |
| PUT returns 500 in Postman but the code looks right | Postman body left on Text instead of JSON for that tab, so the body is never parsed | Set the body type to JSON per tab; the 500's real reason is in the server terminal |

Body and middleware:
| Symptom | Cause | Fix |
|---|---|---|
| POST fails on everything, req.body is undefined | express.json() missing, or written below the routes | Move `app.use(express.json());` to right after `const app = express();` |
| HTML SyntaxError page naming JSON.parse, on a POST | The curl body itself is invalid JSON, usually an unquoted word | Quote strings in the -d body; this error is the parser, not your handler |
| The logger prints the request, then nothing ever responds | The logger middleware never calls next() | Add `next();` at the end of the logger |
| GET works everywhere but POST fails | Only body-reading routes are affected by body problems | Check express.json() placement and the body's JSON validity; GET needs neither |

Server and process:
| Symptom | Cause | Fix |
|---|---|---|
| EADDRINUSE on start | Another process already holds that port, usually a forgotten server | Ports tab in VS Code shows what listens; Ctrl + C the old one, or give the new service its own port |
| The prompt comes back after the running message, but curl still answers the port | A duplicate instance in another terminal tab is the one alive; the copy you are watching gave up | One terminal per service plus one curl terminal; kill the extras with the trash icon |
| Code changes have no effect when tested | The running server holds the old code in memory, or the file was never saved | Ctrl + S every edited file, then Ctrl + C and `node app.js` again |
| MODULE_NOT_FOUND for express, or Cannot find module .../app.js | npm install never ran in this service folder, or node ran in the wrong folder | `pwd` and `ls` first; cd into the service folder; `npm install express dotenv` |
| npm answers E404 for a package | The install command had a typo, e.g. `npm install expressdotenv` as one word | Names are literal: `npm install express dotenv` |
| Browser says Server Not Found, curl cannot resolve hosts, npm hangs | VM network or NAT down, not your code | `ping -c 3 192.168.177.2` on the CNA VM; if the gateway fails, restart VMware NAT Service and VMware DHCP Service in Windows services.msc |

Git:
| Symptom | Cause | Fix |
|---|---|---|
| Push fails: 'origin' does not appear to be a git repository | The repo was made with git init and has no remote | In the real test the Classroom clone has origin built in; verify with `git remote -v` |
| Push fails: src refspec ... does not match any | The branch name in the push has a typo | Copy the exact name from `git branch` |
| git log --online errors | The flag does not exist | It is `git log --oneline` |
| git status shows `../` as untracked | You are standing inside the untracked folder | `cd ..` to the repo root, then git add and commit |
| A full-screen editor opens during a merge | Git wants a merge commit message; the merge already worked | nano: Ctrl + X, then Y, then Enter |
| branch-3 contains the bug fix when it should not | branch-3 was created from branch-2 instead of master | Always `git checkout master` before `git checkout -b branch-3` |
| Clone fails: destination path already exists | A folder with that name is already there | Clone with a second argument as the new folder name; do not delete your original lab work |

## 13. Theory model answers (Task 4)
Shape that earns marks: what it is, how it works, what goes wrong without it. Write in your own words in the test.

Lab 2 Q1, ports locally vs Kubernetes:
Locally all services share one IP, localhost (127.0.0.1). An address is IP plus port, so on the same IP each service needs a different port, because only one process can bind to a port. A second process on the same port crashes with EADDRINUSE, so services use 3000, 3001, 3002. In Kubernetes each Pod gets its own unique internal IP, so IP plus port stays unique even when every service uses the same internal port, for example 80 or 3000.

Lab 3 Q1, why express.Router():
Router lets each resource live in its own file, routes/products.js, routes/reviews.js, instead of one giant app.js. Teams can work in parallel on different files without constant merge conflicts in one shared file. The prefix is written once in app.js when mounting, `app.use('/api/products', productRoutes)`, so inside the router file routes are just / and /:id, shorter and reusable.

Lab 3 Q2, POST vs PUT:
POST creates a new resource. PUT updates an existing resource, or creates it at that id if it does not exist. POST to /api/products adds a product with a new id each time. PUT to /api/products/1 sets product 1 to the data sent.

Lab 3 Q3, why validate again in PUT:
Because PUT replaces the stored data. If invalid data passes, it corrupts an existing good resource and can introduce security problems. Create-time validation does not protect updates, so PUT checks the resource exists first (404), then validates all fields again (400) before overwriting.

Lab 3 Q4, requestId in CloudWatch:
A requestId, or Correlation ID, is a unique ID generated for each request and attached to every log line that request produces, across all services it passes through. CloudWatch mixes thousands of log lines from many requests and services. Searching one requestId filters the noise down to the 5 to 10 lines of that single request, like a FedEx tracking number follows one parcel among thousands.

Lab 3 Q5, Pull Request vs local git merge:
A local merge just combines code. A Pull Request adds a human and process layer before main is touched: code review by teammates, a written record of why the change was made, and CI triggers such as automated tests and linters that must pass first. Problems are caught before they reach main, not after.

Lab 3 Q6, Postman environment variables and test scripts:
In the Tests tab of a Login request, a script saves a value from the response, for example `pm.environment.set("userId", pm.response.json().id)`. Later requests use `{{userId}}` in their URL or body, so the collection chains real data instead of hard-coded values. The whole collection can then run end to end, repeatably, with fresh data each run.

Lab 1 questions, short models:
- Why separate folders per service: each service is independent, its own code, dependencies, port and lifecycle. One service can be changed, restarted or scaled without touching the others.
- How to change a port in the cloud: change the PORT environment variable only. The code reads process.env.PORT, so no code change and no rebuild is needed.
- Why 201 and not 200 for POST: 200 means OK, general success. 201 means Created, a new resource now exists, which is exactly what a successful POST did.
- Where logs go in production: out of the local terminal into a centralised system such as the ELK stack or AWS CloudWatch, where logs from all services can be searched together, which is where requestId becomes essential.

## 14. Test day checklist
Before starting:
- GitHub Classroom link open, git config checked with `git config --global --list`.
- Lab sheets 1 to 3 within reach, this repo open for patterns.
During:
- After every service runs, curl its health route before moving on. Small proofs, early.
- git status before every commit. Confirm the staged list, no .env, no node_modules.
- Commit on master after the refactor works, before touching the bug.
- Restart a service after every code edit before testing it.
- Theory: write the shape, what, how, what goes wrong without it. Do not leave a question at one line.
Final demo (Task 5):
- All services running from master at once.
- Show health for each, GET all, GET by id success, GET by id 404 for a missing id, one query filter, one POST. That set demonstrates every skill in the test.
