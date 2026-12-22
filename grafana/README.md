# SAKHINEX Grafana Cloud Observability Guide

SAKHINEX exposes operational health and Prometheus/OpenMetrics telemetry at:

- `GET /api/health` — JSON health status, PostgreSQL connectivity, and live counts
- `GET /api/metrics` — OpenMetrics / Prometheus text format

## Key Metrics

| Metric | Type | Purpose |
|---|---|---|
| `sakhinex_app_status` | Gauge | Platform health (`1` = healthy, `0` = degraded) |
| `sakhinex_db_connected` | Gauge | PostgreSQL connectivity (`1` = connected, `0` = disconnected) |
| `sakhinex_error_rate_percent` | Gauge | HTTP error rate percentage |
| `sakhinex_http_request_duration_seconds` | Gauge | Latency quantiles (`p50`, `p95`, `avg`) |
| `sakhinex_students_registered_total` | Gauge | Registered students |
| `sakhinex_jobs_active_total` | Gauge | Active job & internship openings |
| `sakhinex_applications_total` | Counter | Total submitted applications |
| `sakhinex_placement_rate_percent` | Gauge | Placement conversion rate (%) |
| `sakhinex_heap_used_bytes` | Gauge | Node.js V8 heap usage |

Import `grafana/dashboard.json` into Grafana Cloud and configure a synthetic check targeting `https://<your-domain>/api/metrics`.
