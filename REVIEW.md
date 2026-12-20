# Review and verification

## Executed checks

- 27 authored lessons with examples, solutions, unfinished starters, and quiz metadata.
- 116 execution checks passed using Pyodide 0.27.7.
- 8 engine and metadata tests passed.
- Runnable counterexamples exercise wrong boundary, filtering, scope, or failure behaviour where specified.
- Reference examples are included in execution checks. SQL scripts share one parser between browser and native checks, including quoted semicolons, comments, and trigger bodies.
- Metadata validation checks unique routes, fixtures, diagrams, supported runtimes, and complete external-lab labels.

## Review boundaries

Browser exercises run locally in a pinned Pyodide 0.27.7 Python runtime, with SQLite when needed. They do not connect to a production database or cloud account. SQL practice uses SQLite; database-specific syntax and behaviour are labelled. Each run starts with fresh sample data and temporary files.

1 external-tool labs are present. Their platform examples are documented and labelled; they were not executed against real vendor services. Native/Pyodide checks cannot establish production performance, distributed guarantees, cloud permissions, or full DAX/M equivalence.

Core-concept review checks the distinctions relevant to this course: logs, troubleshooting, incidents, runbooks, testing, CI/CD, deployment, schema changes, alerts, freshness, observability, documentation. The central hub records cross-course coverage and final release status.

## Shared fixes

The learning engine preserves output when answering quizzes, ignores stale worker events, validates stored progress, handles cancellation, packages imported assets, and keeps local-only tool practice separate from browser execution. Progress is keyed by stable lesson IDs.
