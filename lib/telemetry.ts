import { prisma } from "./db";
import { isDatabaseConfigured } from "./env";

interface MetricEntry {
  method: string;
  endpoint: string;
  statusCode: number;
  durationMs: number;
  timestamp: number;
}

class TelemetryCollector {
  private startTime = Date.now();
  private entries: MetricEntry[] = [];
  private totalRequests = 0;
  private statusCounts: { "2xx": number; "3xx": number; "4xx": number; "5xx": number } = {
    "2xx": 0,
    "3xx": 0,
    "4xx": 0,
    "5xx": 0
  };

  public recordRequest(method: string, endpoint: string, statusCode: number, durationMs: number) {
    this.totalRequests += 1;
    if (statusCode >= 200 && statusCode < 300) this.statusCounts["2xx"] += 1;
    else if (statusCode >= 300 && statusCode < 400) this.statusCounts["3xx"] += 1;
    else if (statusCode >= 400 && statusCode < 500) this.statusCounts["4xx"] += 1;
    else if (statusCode >= 500) this.statusCounts["5xx"] += 1;

    this.entries.push({
      method,
      endpoint: endpoint.split("?")[0],
      statusCode,
      durationMs: Math.max(1, durationMs),
      timestamp: Date.now()
    });

    if (this.entries.length > 200) {
      this.entries.shift();
    }
  }

  public async getSnapshot() {
    const errorCount = this.statusCounts["4xx"] + this.statusCounts["5xx"];
    const errorRatePercent =
      this.totalRequests > 0
        ? Number(((errorCount / this.totalRequests) * 100).toFixed(2))
        : 0;

    const latencies = this.entries.map((e) => e.durationMs).sort((a, b) => a - b);
    const avgLatencyMs =
      latencies.length > 0
        ? Number((latencies.reduce((sum, v) => sum + v, 0) / latencies.length).toFixed(1))
        : 0;

    const p50 = latencies.length > 0 ? latencies[Math.floor(latencies.length * 0.5)] : 0;
    const p95 = latencies.length > 0 ? latencies[Math.floor(latencies.length * 0.95)] : 0;

    let totalStudents = 0;
    let totalJobs = 0;
    let activeJobs = 0;
    let totalApplications = 0;
    let selectedCount = 0;
    let dbConnected = false;

    if (isDatabaseConfigured()) {
      try {
        const [students, jobs, openJobs, apps, selected] = await Promise.all([
          prisma.studentProfile.count(),
          prisma.jobPosting.count(),
          prisma.jobPosting.count({ where: { status: "OPEN" } }),
          prisma.jobApplication.count(),
          prisma.jobApplication.count({ where: { status: "SELECTED" } })
        ]);
        totalStudents = students;
        totalJobs = jobs;
        activeJobs = openJobs;
        totalApplications = apps;
        selectedCount = selected;
        dbConnected = true;
      } catch {
        dbConnected = false;
      }
    }

    const placementRate =
      totalStudents > 0 ? Number(((selectedCount / totalStudents) * 100).toFixed(1)) : 0;

    return {
      totalRequests: this.totalRequests,
      statusCounts: this.statusCounts,
      errorRatePercent,
      avgLatencyMs,
      p50LatencyMs: p50,
      p95LatencyMs: p95,
      uptimeSeconds: Math.floor((Date.now() - this.startTime) / 1000),
      dbConnected,
      business: {
        totalStudents,
        totalJobs,
        activeJobs,
        totalApplications,
        selectedCount,
        placementRate
      }
    };
  }

  public async toPrometheusFormat(): Promise<string> {
    const s = await this.getSnapshot();
    const mem = process.memoryUsage();
    const appStatus = s.errorRatePercent > 20 ? 0 : 1;

    return [
      "# HELP sakhinex_http_requests_total Total HTTP requests handled by SAKHINEX.",
      "# TYPE sakhinex_http_requests_total counter",
      `sakhinex_http_requests_total{status_group="2xx"} ${s.statusCounts["2xx"]}`,
      `sakhinex_http_requests_total{status_group="3xx"} ${s.statusCounts["3xx"]}`,
      `sakhinex_http_requests_total{status_group="4xx"} ${s.statusCounts["4xx"]}`,
      `sakhinex_http_requests_total{status_group="5xx"} ${s.statusCounts["5xx"]}`,
      "",
      "# HELP sakhinex_error_rate_percent Current HTTP error rate percentage.",
      "# TYPE sakhinex_error_rate_percent gauge",
      `sakhinex_error_rate_percent ${s.errorRatePercent}`,
      "",
      "# HELP sakhinex_http_request_duration_seconds HTTP request duration quantiles in seconds.",
      "# TYPE sakhinex_http_request_duration_seconds gauge",
      `sakhinex_http_request_duration_seconds{quantile="0.5"} ${(s.p50LatencyMs / 1000).toFixed(4)}`,
      `sakhinex_http_request_duration_seconds{quantile="0.95"} ${(s.p95LatencyMs / 1000).toFixed(4)}`,
      `sakhinex_http_request_duration_seconds{quantile="avg"} ${(s.avgLatencyMs / 1000).toFixed(4)}`,
      "",
      "# HELP sakhinex_app_status Overall application health (1 = healthy, 0 = degraded).",
      "# TYPE sakhinex_app_status gauge",
      `sakhinex_app_status ${appStatus}`,
      "",
      "# HELP sakhinex_db_connected Database connectivity status (1 = connected, 0 = disconnected).",
      "# TYPE sakhinex_db_connected gauge",
      `sakhinex_db_connected ${s.dbConnected ? 1 : 0}`,
      "",
      "# HELP sakhinex_students_registered_total Total number of registered student candidates.",
      "# TYPE sakhinex_students_registered_total gauge",
      `sakhinex_students_registered_total ${s.business.totalStudents}`,
      "",
      "# HELP sakhinex_jobs_active_total Total active job and internship openings.",
      "# TYPE sakhinex_jobs_active_total gauge",
      `sakhinex_jobs_active_total ${s.business.activeJobs}`,
      "",
      "# HELP sakhinex_applications_total Total job applications submitted by candidates.",
      "# TYPE sakhinex_applications_total counter",
      `sakhinex_applications_total ${s.business.totalApplications}`,
      "",
      "# HELP sakhinex_placement_rate_percent Calculated placement conversion rate.",
      "# TYPE sakhinex_placement_rate_percent gauge",
      `sakhinex_placement_rate_percent ${s.business.placementRate}`,
      "",
      "# HELP sakhinex_uptime_seconds Application uptime in seconds.",
      "# TYPE sakhinex_uptime_seconds counter",
      `sakhinex_uptime_seconds ${s.uptimeSeconds}`,
      "",
      "# HELP sakhinex_heap_used_bytes V8 heap memory consumed.",
      "# TYPE sakhinex_heap_used_bytes gauge",
      `sakhinex_heap_used_bytes ${mem.heapUsed}`,
      ""
    ].join("\n");
  }

  public reset() {
    this.startTime = Date.now();
    this.entries = [];
    this.totalRequests = 0;
    this.statusCounts = { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0 };
  }
}

const globalForTelemetry = globalThis as unknown as { telemetryCollector?: TelemetryCollector };
export const telemetry = globalForTelemetry.telemetryCollector ?? new TelemetryCollector();

if (process.env.NODE_ENV !== "production") {
  globalForTelemetry.telemetryCollector = telemetry;
}
