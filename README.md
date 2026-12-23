# Troubleshooting & Delivery

[Open the course](https://snowwulf96.github.io/troubleshooting-and-delivery/) · [Learning hub](https://snowwulf96.github.io/data-learning-hub/)

Investigate failures, test fixes, release safely, and build actionable monitoring.

27 focused lessons in 9 modules, with 15 linked concept guides. Each guide uses a course example and links to primary documentation. Lessons keep definitions optional rather than inserting a glossary wall into the exercise. Related commands and methods are grouped around useful tasks.

Practice includes runnable examples, challenges, hints, solutions, and a quick concept question. Progress stays in this browser only; there is no account or cross-device sync.

## Learning path

Useful first: [Python Automation](https://snowwulf96.github.io/python-basics/), [SQL Foundations](https://snowwulf96.github.io/sql-basics/), [Systems & Tooling](https://snowwulf96.github.io/systems-and-tooling/).

| Module | Topic | Lessons |
| --- | --- | --- |
| 1 | Start with evidence | A symptom is not a root cause; Scope the incident and affected population; Build a timeline with explicit timestamps |
| 2 | Make logs useful and safe | Log events with a predictable structure; Correlate one logical run across components; Keep secrets and sensitive payloads out of logs |
| 3 | Diagnose the connection layer | DNS, TCP, TLS, authentication, query; Investigate TLS trust and hostname failures; Retry transient failures only when reruns are safe |
| 4 | Investigate wrong or missing data | Find missing records by stable identity; Distinguish replays from conflicting versions; Detect schema changes before they reach consumers |
| 5 | Turn assumptions into evidence | Unit, integration, and end-to-end tests; Reconcile counts, identities, and business totals; Timezones, event time, and stale data |
| 6 | Track what you are releasing | Review scripts, schema, and configuration together; Promote the artifact you actually tested; Validate configuration before connecting |
| 7 | Deploy without breaking the contract | Stage compatible schema changes; Use explicit preconditions for promotion; Rollback needs a code plan and a data plan |
| 8 | Make monitoring actionable | Define what success means to a consumer; An alert needs a useful response; Write a runbook another person can follow |
| 9 | Recover and learn without losing the evidence | Coordinate the response and communicate uncertainty; Document causes, contributing conditions, and actions; Project: gate a candidate after an incident |

## Practice environment

Python and SQLite exercises run in pinned Pyodide 0.27.7 with fresh sample data. Vendor-specific syntax and platform labs are labelled. Browser models do not run DAX/M, Spark, Terraform, Kubernetes, Argo, or cloud administration.

1 lessons have optional external labs with their required tools and permissions stated. AD, Microsoft 365, Power BI, cloud, and other vendor services were not provisioned or changed by this course. Some portable Bash/CMD/Git examples were separately run in isolated practice folders; the central release report records that exact scope.

## Develop and check

Use Node.js 22+ and Python 3 with SQLite. No npm dependencies are required.

```sh
npm run dev
npm test
npm run test:python
npm run build
```

The build writes dist/. GitHub Actions checks and publishes main-branch updates to Pages. Use HTTP localhost, rather than opening index.html as a file. Lessons are in curriculum.js and any imported lesson files; linked guide content is in concepts.js.

## Recorded verification

11 engine/metadata tests and 116 execution checks passed. These establish the specified contracts, not correctness of arbitrary submissions or production configuration. See [REVIEW.md](REVIEW.md), [verification.json](verification.json), and the [central coverage review](https://github.com/SnowWulf96/data-learning-hub/blob/main/COVERAGE.md).
