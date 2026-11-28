# ET0745 (CNAD) Lab Test: Full Cheatsheet
Test: Thu 3 Dec 2026, 90 minutes, individual. Based on Labs 1 to 3 and the teacher's Lab Test Briefing.
Companion file: README.md in the same repo explains the practice project that demonstrates everything below.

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

## 4. Route patterns (Labs 2 and 3)
Generic routes file, swap the resource name, fields and data:
```js
const express = require('express');
const router = express.Router();

let items = [
  { id: 1, name: 'Example 1', price: 10 },
  { id: 2, name: 'Example 2', price: 5 }
];

// GET all, with optional query filtering (Task 3 pattern)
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
- parseInt in every id lookup. req.params.id is always a string, `"1"`. Data ids are numbers, `1`. `===` checks value and type, so `"1" === 1` is false and find returns nothing. Symptom: GET all works, GET by id always 404. That symptom pattern is how you spot this bug in Task 2.
- POST order: read body, check required fields (400), check types and ranges (400), create, push, return 201.
- PUT order: find first (404 if missing), then validate all fields again (400), then overwrite, return 200. Validating before finding, or skipping validation, are both marked wrong.
- DELETE uses findIndex and splice. index -1 means not found. Success is 204, No Content, so `.send()` with no body.
- Query filtering: req.query holds everything after the ? in the URL. Start from the full list, apply one if per filter, return what survives. Number fields from a query are strings, so parseInt them. In curl, quote any URL containing ? or &, or the shell cuts the command at the &.

Status codes:
| Code | Meaning | Used for |
|---|---|---|
| 200 | OK | GET success, PUT success, health |
| 201 | Created | POST success, a new resource was made. Not 200, because something new exists |
| 204 | No Content | DELETE success, nothing to return |
| 400 | Bad Request | Missing fields, wrong types, invalid values. Client error, never 500 for bad input |
| 403 | Forbidden | API key missing or wrong (Lab 2) |
| 404 | Not Found | Id does not exist |

## 5. API key security (Lab 2)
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
Test it:
```bash
curl -X POST http://localhost:3001/api/products -H "Content-Type: application/json" -d '{"name": "Test", "price": 10}'
# expect 403 without the header
curl -X POST http://localhost:3001/api/products -H "Content-Type: application/json" -H "x-api-key: your-secret-key" -d '{"name": "Test", "price": 10}'
# expect 201 with the header
```

## 6. Correlation ID and observability (Lab 3)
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

## 7. Git workflow (Tasks 1, 2, 3 and 5)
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
Daily commands and what they actually do:
- `git status` shows your branch, staged files (green) and unstaged or untracked files (red).
- `git add .` stages everything in the current folder, respecting .gitignore.
- `git commit -m "message"` saves a snapshot of staged files into history, locally only.
- `git push origin master` uploads master's commits to GitHub.
- `git branch` lists local branches, star marks the one you are on.
- `git branch -a` lists all: local branches plus remotes/origin/... records of what GitHub has.
- `git log --oneline` shows history, newest first, with branch labels.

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

Task 3 branch flow: branch 3 starts from master, NOT from branch 2.
```bash
git checkout master
git checkout -b branch-3
# build Service3, verify with curl
git add .
git commit -m "Added Service3 with query implementation"
git push -u origin branch-3
```
Why from master: branch 2 and branch 3 are separate jobs. Branching from branch 2 would smuggle the bug fix into branch 3, and the Task 5 merge story breaks.

Task 5 merge flow:
```bash
git checkout master
git merge branch-2
git merge branch-3
git log --oneline
git push origin master
```
Merge copies a branch's commits into the branch you are standing on. If an editor opens asking for a merge commit message, the merge already worked. On this VM the editor is nano: press Ctrl + X, then Y, then Enter, to accept the default message. Conflicts are unlikely when branches touched different files or different lines.

## 8. Testing with curl (Task 5 demo set)
Run each service in its own terminal, `node app.js` inside its folder, and test from a separate terminal.
```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/<resource>
curl http://localhost:3000/api/<resource>/1
curl http://localhost:3000/api/<resource>/99
curl "http://localhost:3000/api/<resource>?field=value"
curl -X POST http://localhost:3000/api/<resource> -H "Content-Type: application/json" -d '{"field": "value", "price": 10}'
curl -X PUT http://localhost:3000/api/<resource>/1 -H "Content-Type: application/json" -d '{"field": "new value", "price": 20}'
curl -i -X DELETE http://localhost:3000/api/<resource>/1
```
Notes: `-i` shows the status line and headers, use it for DELETE because 204 has no body to show. Quote URLs with ? or &. A POST that returns an error JSON with a 400 message means validation worked, read the message before assuming a crash.
Postman alternative: same URLs and methods, body set to raw JSON, environment variables can hold values like baseUrl or ids between requests.

## 9. Error table, read the error before guessing
| Symptom | Cause | Fix |
|---|---|---|
| `Cannot find module .../service/app.js` or MODULE_NOT_FOUND for express | node ran in the wrong folder, or npm install was never run in this service folder | `pwd`, `ls`. cd into the service folder, `npm install express dotenv` |
| npm install says up to date, audited 1 package, no node_modules | Ran `npm install` with no package names and empty dependencies | `npm install express dotenv`, then check dependencies appear in package.json |
| `ReferenceError: app is not defined` in routes file | Monolith code pasted unchanged, app.get with full paths | Change to router, strip paths to / and /:id, see Section 3 |
| `EADDRINUSE` on start | Another process already uses that port, usually an old server still running | Find the old terminal and Ctrl + C it, or give the new service its own port in .env |
| Browser shows `Cannot GET /` | Server is running, but no route exists for / | Normal. Use /health or the real API paths |
| GET all works, GET by id always 404 | String vs number id comparison, missing parseInt | `parseInt(req.params.id)` in find and findIndex |
| POST returns 400 for good-looking data | express.json() missing, so req.body is undefined, or a field name in the test data does not match the code | Check app.use(express.json()) comes before routes, compare field names exactly |
| Changes to code have no effect | Old server still running old code in memory | Ctrl + C the server, run `node app.js` again |
| `fatal: destination path already exists` on clone | A folder with that name is already there | Clone with a second argument as the new folder name, do not delete your original lab work |
| Merge opens a full-screen editor | Git wants a merge commit message | nano: Ctrl + X, Y, Enter. It is not an error |
| Server Not Found in browser, npm hangs, curl cannot resolve host | VM network or NAT down, not your code | Check `ping -c 3 192.168.177.2` on the CNA VM. If the gateway fails, restart VMware NAT Service and VMware DHCP Service in Windows services.msc |

## 10. Theory model answers (Task 4)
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

## 11. Test day checklist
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
