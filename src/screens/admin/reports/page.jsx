import { useCallback, useEffect, useState } from "react";
import { dashboardService } from "@/services/dashboard-service";

const renewalStatuses = [
  ["UPCOMING", "Upcoming"],
  ["DUE_SOON", "Due soon"],
  ["DUE_TODAY", "Due today"],
  ["EXPIRED", "Expired"],
  ["RENEWED", "Renewed"],
  ["NOT_RENEWED", "Not renewed"],
];

const getRows = (response) => {
  const data = response?.data ?? response;
  return Array.isArray(data) ? data : (data?.records ?? data?.items ?? data?.rows ?? []);
};

const getStatusCount = (reportRows, status) => {
  const row = reportRows.find((item) => item?.status === status);
  const count = Number(row?.count ?? row?.total ?? row?.quantity ?? row?.policies ?? 0);
  return Number.isFinite(count) ? count : 0;
};

export const ReportsPage = () => {
  const [renewalReport, setRenewalReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await dashboardService.getReportsRenewals();
      setRenewalReport(getRows(response));
    } catch (err) {
      setError(err?.message || "Could not load the renewal report.");
      setRenewalReport([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-1 py-1 lg:px-3 lg:py-3">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#183d50]">Renewal report</h1>
          <p className="mt-1 text-sm text-[#5c7481]">Policy renewal status overview.</p>
        </div>
        <button type="button" onClick={load} disabled={loading} className="rounded-lg bg-[#075778] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
          {loading ? "Loading…" : "Refresh report"}
        </button>
      </header>

      {error && <div role="alert" className="rounded-lg border border-[#f2b8b5] bg-[#fff4f2] p-3 text-sm text-[#93000a]">{error}</div>}

      <section className="overflow-hidden rounded-xl border border-[#e4edf2] bg-white">
        <div className="border-b border-[#e4edf2] p-4"><h2 className="font-bold text-[#183d50]">Renewal report</h2><p className="mt-1 text-xs text-[#5c7481]">Policy renewal status overview.</p></div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {renewalStatuses.map(([status, label]) => {
            const count = getStatusCount(renewalReport, status);
            return <article key={status} className="rounded-lg border border-[#e4edf2] bg-[#f8fbfd] p-4">
              <h3 className="text-xs font-semibold text-[#5c7481]">{label}</h3>
              <p className="mt-2 text-xl font-bold text-[#183d50]">{count.toLocaleString("en-IN")}</p>
            </article>;
          })}
        </div>
      </section>
    </div>
  );
};
