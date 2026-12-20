# Troubleshooting & Delivery

[Open the course](https://snowwulf96.github.io/troubleshooting-and-delivery/) · [Learning hub](https://snowwulf96.github.io/data-learning-hub/)

Investigate failures, test fixes, release safely, and build actionable monitoring.

27 lessons across 9 modules. Each lesson includes a core explanation, a worked example, an exercise, hints, a solution, and a quiz. The course also has a searchable reference, downloads, and browser-local progress.

## Learning path

Useful first: [Python Automation](https://snowwulf96.github.io/python-basics/), [SQL Foundations](https://snowwulf96.github.io/sql-basics/), [Systems & Tooling](https://snowwulf96.github.io/systems-and-tooling/).

| Module | Topic | Lessons | Coverage |
| --- | --- | --- | --- |
| 1 | Start with evidence | 3 | A symptom is not a root cause; Scope the incident and affected population; Build a timeline with explicit timestamps |
| 2 | Make logs useful and safe | 3 | Log events with a predictable structure; Correlate one logical run across components; Keep secrets and sensitive payloads out of logs |
| 3 | Diagnose the connection layer | 3 | DNS, TCP, TLS, authentication, query; Investigate TLS trust and hostname failures; Retry transient failures only when reruns are safe |
| 4 | Investigate wrong or missing data | 3 | Find missing records by stable identity; Distinguish replays from conflicting versions; Detect schema changes before they reach consumers |
| 5 | Turn assumptions into evidence | 3 | Unit, integration, and end-to-end tests; Reconcile counts, identities, and business totals; Timezones, event time, and stale data |
| 6 | Track what you are releasing | 3 | Review scripts, schema, and configuration together; Promote the artifact you actually tested; Validate configuration before connecting |
| 7 | Deploy without breaking the contract | 3 | Stage compatible schema changes; Use explicit preconditions for promotion; Rollback needs a code plan and a data plan |
| 8 | Make monitoring actionable | 3 | Define what success means to a consumer; An alert needs a useful response; Write a runbook another person can follow |
| 9 | Recover and learn without losing the evidence | 3 | Coordinate the response and communicate uncertainty; Document causes, contributing conditions, and actions; Project: gate a candidate after an incident |

## Practice environment

Browser exercises run locally in a pinned Pyodide 0.27.7 Python runtime, with SQLite when needed. They do not connect to a production database or cloud account. SQL practice uses SQLite; database-specific syntax and behaviour are labelled. Each run starts with fresh sample data and temporary files.

1 lessons also include explicitly labelled external-tool labs. Those need the named tool or platform and suitable access; they are not executed by the browser or the local curriculum test suite. Cloud labs may incur costs if you choose to run them.

Progress and drafts are saved in this browser only, without an account or cross-device sync. Clearing browser storage clears progress. Download code you want to retain. Do not paste secrets.

## Develop and verify

Use Node.js 22+ and Python 3 with SQLite. There are no npm dependencies.

```sh
npm run dev
npm test
npm run test:python
npm run build
```

The server prints a localhost URL. Serve over HTTP rather than opening index.html directly. GitHub Actions checks the course and deploys main-branch pushes to GitHub Pages.

Content is in curriculum.js. Branding is in course.js. Static output is built into dist/.

## Verification and limits

The recorded run passed 116 execution checks and 8 engine/metadata tests. See [REVIEW.md](REVIEW.md) and [verification.json](verification.json). These checks catch specified mistakes, not every possible incorrect program.

## Primary references

- [Google SRE monitoring](https://sre.google/sre-book/monitoring-distributed-systems/)
- [Python timezone-aware datetimes](https://docs.python.org/3/library/datetime.html)
- [OpenTelemetry log data model](https://opentelemetry.io/docs/specs/otel/logs/data-model/)
- [Python logging](https://docs.python.org/3/library/logging.html)
- [PostgreSQL connection parameters](https://www.postgresql.org/docs/current/libpq-connect.html)
- [PostgreSQL TLS verification](https://www.postgresql.org/docs/current/libpq-ssl.html)
- [Python unittest concepts](https://docs.python.org/3/library/unittest.html)
- [Git diff](https://git-scm.com/docs/git-diff)
- [GitHub workflow artifacts](https://docs.github.com/en/actions/tutorials/store-and-share-data)
- [GitHub deployment reviews](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/review-deployments)
- [Google SRE postmortem practice](https://sre.google/workbook/postmortem-culture/)
