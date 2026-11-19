import { useCallback, useEffect, useState } from "react";
import { dashboardService } from "@/services/dashboard-service";

const summaryMetrics = [
  { key: "customers", label: "Customers" },
  { key: "leads", label: "Leads" },
  { key: "policies", label: "Policies" },
];

const renewalStatuses = [
  ["UPCOMING", "Upcoming"],
  ["DUE_SOON", "Due soon"],
  ["DUE_TODAY", "Due today"],
  ["EXPIRED", "Expired"],
  ["RENEWED", "Renewed"],
  ["NOT_RENEWED", "Not renewed"],
];

const getPayload = (response) => response?.data ?? response ?? null;
const getRows = (value) => (Array.isArray(value) ? value : []);

function getStatusMetric(rows, status, field) {
  const row = rows.find((item) => item?.status === status);
  const value = Number(row?.[field] ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function formatCount(value) {
  const count = Number(value);
  return Number.isFinite(count) ? count.toLocaleString("en-IN") : "—";
}

export const ReportsPage = () => {
  const [summary, setSummary] = useState(null);
  const [renewalReport, setRenewalReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryResponse, renewalsResponse] = await Promise.all([
        dashboardService.getReportsSummary(),
        dashboardService.getReportsRenewals(),
      ]);
      setSummary(getPayload(summaryResponse));
      setRenewalReport(getRows(getPayload(renewalsResponse)));
    } catch (err) {
      setError(err?.message || "Could not load report data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 px-4 py-5 lg:px-8">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={fetchReports}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-[#7054a5] px-4 py-2 text-xs font-bold text-[#ffffff] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-base">
            refresh
          </span>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#ffdad6] bg-[#fff4f2] p-4 text-sm text-[#93000a]"
        >
          {error}
        </div>
      )}

      <section
        aria-label="CRM record totals"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {summaryMetrics.map(({ key, label }) => (
          <article
            key={key}
            className="rounded-xl border border-[#f0eef3] bg-white p-5 shadow-xs"
          >
            <h2 className="text-xs font-bold uppercase text-[#716d78]">{label}</h2>
            <p className="mt-2 text-3xl font-bold tabular-nums text-[#302d36]">
              {loading ? "..." : formatCount(summary?.[key])}
            </p>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-4">
        <ReportMetrics
          title="Renewal status"
          description="Renewal records grouped by status."
          loading={loading}
          rows={getRows(renewalReport)}
          statuses={renewalStatuses}
          valueField="count"
          formatValue={formatCount}
        />
      </section>
    </div>
  );
};

function ReportMetrics({
  title,
  description,
  loading,
  rows,
  statuses,
  valueField,
  formatValue,
  countField,
}) {
  return (
    <section className="rounded-xl border border-[#f0eef3] bg-white p-5 shadow-xs">
      <div className="mb-4 border-b border-[#f0eef3] pb-3">
        <h2 className="text-sm font-bold text-[#302d36]">{title}</h2>
        <p className="mt-1 text-[11px] text-[#716d78]">{description}</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {statuses.map(([status, label]) => (
          <article key={status} className="rounded-lg bg-[#f7f6f8]/70 p-4">
            <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#716d78]">
              {label}
            </h3>
            <p className="mt-2 text-xl font-bold tabular-nums text-[#302d36]">
              {loading
                ? "..."
                : formatValue(getStatusMetric(rows, status, valueField))}
            </p>
            {countField && !loading && (
              <p className="mt-1 text-[11px] text-[#716d78]">
                {formatCount(getStatusMetric(rows, status, countField))} records
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}