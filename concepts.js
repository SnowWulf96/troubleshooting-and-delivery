// Plain-language prerequisite explanations and primary reading links.
export const concepts = [
  {
    "id": "symptoms-causes-impact-and-evidence",
    "title": "Symptoms, causes, impact, and evidence",
    "pattern": "symptom|cause|impact|evidence|scope",
    "explanation": "A symptom is what you observe; a cause explains how it happened. Impact identifies which people, records, or services were affected. Evidence is a recorded observation that supports or challenges an explanation. A plausible story is not yet proof.",
    "example": "A failed dashboard refresh is a symptom. A denied source credential may be its cause; the impact depends on which reports and consumers rely on it.",
    "reading": "https://sre.google/sre-book/effective-troubleshooting/"
  },
  {
    "id": "timestamps-timezones-and-timelines",
    "title": "Timestamps, timezones, and timelines",
    "pattern": "time|timestamp|timezone|UTC|interval",
    "explanation": "A timestamp records a time according to stated rules. A timezone gives a local-time interpretation, including possible clock changes. A timeline orders events using comparable times. Event occurrence, log receipt, and pipeline processing can have different timestamps.",
    "example": "A log entry received at 10:05 may describe a source event from 09:58. Comparing local strings from different zones can put events in the wrong order.",
    "reading": "https://opentelemetry.io/docs/specs/otel/logs/data-model/"
  },
  {
    "id": "structured-logs-and-correlation-identifiers",
    "title": "Structured logs and correlation identifiers",
    "pattern": "log|correlat|structured|diagnostic",
    "explanation": "A structured log uses consistent named fields rather than only a free-form sentence. A correlation identifier links events from one logical request or run across components. Separate attempt identifiers can distinguish repeated attempts within that logical run.",
    "example": "Use fields such as run_id, attempt, step, and status so you can trace one failed load without guessing from message wording.",
    "reading": "https://opentelemetry.io/docs/concepts/signals/logs/"
  },
  {
    "id": "redaction-and-data-minimisation",
    "title": "Redaction and data minimisation",
    "pattern": "secret|sensitive|redact|minimis",
    "explanation": "Redaction removes or masks content that must not be exposed. Data minimisation records only the detail needed for the investigation. Logs have their own access and retention risks, so a diagnostic tool should not copy entire private records by default.",
    "example": "A database name, error category, and run identifier can be useful; passwords and bearer tokens should not appear in a copied connection string.",
    "reading": "https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html"
  },
  {
    "id": "dns-tcp-tls-identity-and-query-layers",
    "title": "DNS, TCP, TLS, identity, and query layers",
    "pattern": "DNS|TCP|TLS|connection|hostname|trust",
    "explanation": "DNS resolves names, TCP establishes a transport connection, and TLS protects the connection and verifies the intended peer under its configuration. Authentication checks identity; authorisation checks permissions. A SQL query then has its own execution behaviour. Test the boundary that actually failed.",
    "example": "A hostname mismatch is a TLS identity issue; adding an index will not fix it. A valid TLS session can still receive a permission error.",
    "reading": "https://www.postgresql.org/docs/current/libpq-ssl.html"
  },
  {
    "id": "transient-errors-retries-and-idempotency",
    "title": "Transient errors, retries, and idempotency",
    "pattern": "transient|retri|backoff|idempoten|replay",
    "explanation": "A transient failure may disappear without a data or code correction. A retry repeats an attempt, with bounded backoff or delay. Idempotency means repeating the same logical operation has the same intended effect as doing it once; safe retries require an explicit effect policy.",
    "example": "After a timeout, a write may already have succeeded. Blindly submitting it again can create a duplicate unless the operation has a suitable stable identity or idempotency contract.",
    "reading": "https://learn.microsoft.com/en-us/azure/architecture/patterns/retry"
  },
  {
    "id": "stable-identities-duplicates-and-versions",
    "title": "Stable identities, duplicates, and versions",
    "pattern": "identit|duplicate|version|missing.record",
    "explanation": "A stable identity tells you which logical thing or event a record represents across deliveries. A duplicate repeats the same logical information; a newer version may intentionally change it. Counting rows alone cannot distinguish a replay, an update, and a missing business entity.",
    "example": "Two deliveries of order 42 version 1 may be replays; order 42 version 2 may be a correction that must replace or coexist with the earlier state by policy.",
    "reading": "https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing"
  },
  {
    "id": "schema-drift-and-contracts",
    "title": "Schema drift and contracts",
    "pattern": "schema|contract|compatib",
    "explanation": "A schema describes fields and types. Schema drift is an observed change from the expected structure. A contract also defines meanings and compatibility rules. A new optional field and a changed meaning for an existing field have different effects on consumers.",
    "example": "Changing amount from a number to formatted currency text can break calculations even when the field name stays the same.",
    "reading": "https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design"
  },
  {
    "id": "unit-integration-and-end-to-end-tests",
    "title": "Unit, integration, and end-to-end tests",
    "pattern": "unit|integration|end.to.end|test.level",
    "explanation": "A unit test checks a small isolated behaviour. An integration test checks components at a boundary, such as code talking to a real database. An end-to-end test exercises a complete workflow through the relevant system. Each provides different evidence and can miss failures outside its scope.",
    "example": "A parser unit test does not prove a deployed job can reach the database with its actual credentials and network settings.",
    "reading": "https://learn.microsoft.com/en-us/dotnet/core/testing/"
  },
  {
    "id": "reconciliation-freshness-and-completeness",
    "title": "Reconciliation, freshness, and completeness",
    "pattern": "reconcil|freshness|complete|count",
    "explanation": "Reconciliation compares outputs with expected identities, quantities, or totals. Completeness asks whether the required population is present. Freshness asks whether data is recent enough. Matching row counts is weak evidence if one missing identity was replaced by a duplicate.",
    "example": "Expected IDs {1,2,3} and output IDs {1,1,3} both contain three rows, but the output is incomplete and duplicated.",
    "reading": "https://sre.google/workbook/implementing-slos/"
  },
  {
    "id": "git-revisions-artifacts-and-provenance",
    "title": "Git revisions, artifacts, and provenance",
    "pattern": "Git|revision|artifact|provenance|immutab",
    "explanation": "A revision identifies a recorded version of code. An artifact is a built item such as a package or image. Provenance records where that artifact came from and how it was produced. An immutable reference identifies fixed content, rather than a label that can move to a different build.",
    "example": "Promote the exact package you tested instead of rebuilding unrelated content and labelling it latest.",
    "reading": "https://slsa.dev/spec/v1.0/provenance"
  },
  {
    "id": "configuration-validation-and-release-gates",
    "title": "Configuration validation and release gates",
    "pattern": "config|gate|promotion|precondition",
    "explanation": "Validation checks settings against explicit rules before using them. A release gate is a condition that must be satisfied before promotion. A present approval field is not the same as an approval value that genuinely indicates success.",
    "example": "Require the expected environment, schema version, tested artifact, and explicit approval; reject missing fields, false flags, and ambiguous text.",
    "reading": "https://sre.google/workbook/canarying-releases/"
  },
  {
    "id": "expand-contract-and-rollback",
    "title": "Expand-contract and rollback",
    "pattern": "expand.contract|rollback|deploy|migration",
    "explanation": "Expand-contract first introduces a compatible new shape, then migrates users or data, and only later removes the old shape. Rollback restores a previous acceptable state, but code rollback does not automatically undo database changes or external side effects.",
    "example": "Reverting a script does not remove rows it already published. A release needs a separate correction or data-recovery policy.",
    "reading": "https://www.postgresql.org/docs/current/ddl-alter.html"
  },
  {
    "id": "slis-slos-monitoring-and-alerts",
    "title": "SLIs, SLOs, monitoring, and alerts",
    "pattern": "SLI|SLO|objective|alert|monitor",
    "explanation": "An SLI, service-level indicator, measures a service outcome such as successful requests or data freshness. An SLO, service-level objective, sets the target for that indicator. Monitoring gathers signals; an alert asks someone or something to act when a meaningful condition occurs.",
    "example": "An alert should state affected service, time, evidence, owner, and first action. A high CPU number alone may not identify a consumer-impacting failure.",
    "reading": "https://sre.google/workbook/implementing-slos/"
  },
  {
    "id": "runbooks-incident-roles-and-postmortems",
    "title": "Runbooks, incident roles, and postmortems",
    "pattern": "runbook|incident|postmortem|recovery|capstone",
    "explanation": "A runbook is a practical response procedure with checks, safe actions, verification, and escalation. Incident roles coordinate decisions and communication. A postmortem records what happened, contributing conditions, evidence, and owned follow-up so the same failure is less likely to recur.",
    "example": "An action saying improve monitoring is vague; an owned task to alert on missing order IDs with a due date is reviewable.",
    "reading": "https://sre.google/sre-book/postmortem-culture/"
  }
];
