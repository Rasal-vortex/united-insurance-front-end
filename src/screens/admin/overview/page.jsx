import { useCallback, useEffect, useState } from "react";
import { reportService } from "@/services/report-service";
import { branchService } from "@/services/branch-service";
import { dashboardService } from "@/services/dashboard-service";
import { TablePagination } from "@/components/ui/table-pagination";

const PAGE_SIZE = 10;
const unwrap = (response) => response?.data ?? response;
const rows = (response) => {
  const data = unwrap(response);
  return Array.isArray(data)
    ? data
    : (data?.records ?? data?.items ?? data?.rows ?? []);
};
const money = (value) =>
  `₹${Number(value ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const emptyFilters = {
  from: "",
  to: "",
  branchId: "",
  insuranceClass: "",
  status: "",
};
const dateInputValue = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const getDefaultDateRange = () => {
  const to = new Date();
  const from = new Date(to);
  const dayOfMonth = from.getDate();
  from.setDate(1);
  from.setMonth(from.getMonth() - 1);
  const daysInPreviousMonth = new Date(
    from.getFullYear(),
    from.getMonth() + 1,
    0,
  ).getDate();
  from.setDate(Math.min(dayOfMonth, daysInPreviousMonth));
  return {
    ...emptyFilters,
    from: dateInputValue(from),
    to: dateInputValue(to),
  };
};
const summaryMetrics = [
  { key: "customers", label: "Customers" },
  { key: "leads", label: "Leads" },
  { key: "policies", label: "Policies" },
];
const financialLabels = {
  charges: "Charges",
  customerPayments: "Customer payments",
  customerCredits: "Customer credits",
  policyPremiums: "Policy premiums",
  policyAmountPartOne: "Premium part one",
  policyAmountPartTwo: "Premium part two",
  operatingExpenses: "Operating expenses",
  netCashFlow: "Net cash flow",
};

export const OverviewPage = ({ onNavigate, user }) => {
  const isAdmin = user?.userType === "ADMIN";
  const [filters, setFilters] = useState(() => getDefaultDateRange());
  const [branches, setBranches] = useState([]);
  const [summary, setSummary] = useState(null);
  const [financial, setFinancial] = useState(null);
  const [statusRows, setStatusRows] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAdmin) return;
    branchService
      .getBranches({ page: 1, limit: 100 })
      .then((response) => setBranches(rows(response)))
      .catch(() => setBranches([]));
  }, [isAdmin]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params = Object.fromEntries(
      Object.entries(filters)
        .filter(([, value]) => value)
        .map(([key, value]) => {
          if (key === "from")
            return [key, new Date(`${value}T00:00:00`).toISOString()];
          if (key === "to")
            return [key, new Date(`${value}T23:59:59.999`).toISOString()];
          return [key, value];
        }),
    );
    try {
      const summaryResponse = await dashboardService.getReportsSummary();
      setSummary(unwrap(summaryResponse));
    } catch (err) {
      console.error("Dashboard summary loading failed:", err);
      setSummary(null);
    }

    try {
      const [statusResponse, financialResponse] = await Promise.all([
        reportService.getStatus(params),
        reportService.getFinancial({
          from: params.from,
          to: params.to,
          ...(isAdmin && params.branchId ? { branchId: params.branchId } : {}),
        }),
      ]);
      setStatusRows(rows(statusResponse));
      setFinancial(unwrap(financialResponse));
      setPage(1);
    } catch (err) {
      setError(err?.message || "Could not load the overview.");
      setSummary(null);
      setStatusRows([]);
      setFinancial(null);
    } finally {
      setLoading(false);
    }
  }, [filters, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (key) => (event) => {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: event.target.value }));
  };
  const metric = (label, value, isAmount = true) => (
    <article
      key={label}
      className="rounded-xl border border-[#e4edf2] bg-white p-4"
    >
      <h2 className="text-xs font-semibold text-[#5c7481]">{label}</h2>
      <p className="mt-2 text-2xl font-bold text-[#183d50]">
        {isAmount ? money(value) : Number(value ?? 0).toLocaleString("en-IN")}
      </p>
    </article>
  );
  const visibleStatusRows = statusRows.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );
  const totalPages = Math.max(1, Math.ceil(statusRows.length / PAGE_SIZE));

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-1 py-1 lg:px-3 lg:py-3">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#183d50]">Overview</h1>
          <p className="mt-1 text-sm text-[#5c7481]">
            Dashboard summary, financial totals, and policy and customer status.
          </p>
        </div>
      </header>

      <section
        aria-label="Overview filters"
        className="grid gap-3 rounded-xl border border-[#e4edf2] bg-white p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        <label className="text-xs font-semibold">
          From
          <input
            type="date"
            value={filters.from}
            onChange={setFilter("from")}
            className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
          />
        </label>
        <label className="text-xs font-semibold">
          To
          <input
            type="date"
            value={filters.to}
            onChange={setFilter("to")}
            className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
          />
        </label>
        {isAdmin && (
          <label className="text-xs font-semibold">
            Branch
            <select
              value={filters.branchId}
              onChange={setFilter("branchId")}
              className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
            >
              <option value="">All branches</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name || branch.branchName || branch.code}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="text-xs font-semibold">
          Insurance class
          <select
            value={filters.insuranceClass}
            onChange={setFilter("insuranceClass")}
            className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
          >
            <option value="">All</option>
            <option value="FIRST_CLASS">First Class</option>
            <option value="THIRD_PARTY">Third Party</option>
          </select>
        </label>
        <label className="text-xs font-semibold">
          Policy status
          <select
            value={filters.status}
            onChange={setFilter("status")}
            className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
          >
            <option value="">All</option>
            <option value="ACTIVE">Active</option>
            <option value="EXPIRED">Expired</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </label>
        <button
          type="button"
          onClick={() => {
            setPage(1);
            setFilters(getDefaultDateRange());
          }}
          className="self-end rounded-lg border border-[#d8e5ec] bg-white px-4 py-2.5 text-xs font-semibold text-[#183d50] hover:bg-[#f4f8fb]"
        >
          Clear filters
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#f2b8b5] bg-[#fff4f2] p-3 text-sm text-[#93000a]"
        >
          {error}
        </div>
      )}

      <section>
        <div className="mb-3">
          <h2 className="font-bold text-[#183d50]">Dashboard summary</h2>
          <p className="mt-1 text-xs text-[#5c7481]">
            Overall customer, lead, and policy statistics.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {summaryMetrics.map(({ key, label }) =>
            metric(label, summary?.[key] ?? summary?.data?.[key] ?? 0, false),
          )}
        </div>
      </section>

      <section>
        <div className="mb-3">
          <h2 className="font-bold text-[#183d50]">Financial totals</h2>
          <p className="mt-1 text-xs text-[#5c7481]">
            Financial summary based on selected filters.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(financialLabels).map(([key, label]) =>
            metric(label, financial?.[key]),
          )}
        </div>
      </section>
      <p className="-mt-3 text-xs text-[#5c7481]">
        Net cash flow is customer payments minus recorded operating expenses; it
        is not a formal profit calculation.
      </p>

      <section className="overflow-hidden rounded-xl border border-[#e4edf2] bg-white">
        <div className="border-b border-[#e4edf2] p-4">
          <h2 className="font-bold text-[#183d50]">
            Policy and customer status
          </h2>
          <p className="mt-1 text-xs text-[#5c7481]">
            {statusRows.length} rows{loading ? " · updating" : ""}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-[#f4f8fb] text-xs text-[#5c7481]">
              <tr>
                {[
                  "Policy",
                  "Customer",
                  "Mobile",
                  "Class",
                  "Vehicle",
                  "Status",
                  "Outstanding",
                ].map((heading) => (
                  <th className="p-3" key={heading}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleStatusRows.map((row) => (
                <tr
                  key={row.policyId || `${row.customerId}-${row.policyNumber}`}
                  className="border-t"
                >
                  <td className="px-3 py-1 font-semibold">
                    {row.policyNumber || "—"}
                    <div className="text-xs font-normal text-[#5c7481]">
                      {money(row.amount)}
                    </div>
                  </td>
                  <td className="px-3 py-1">{row.name || "—"}</td>
                  <td className="px-3 py-1">{row.mobileNumber || "—"}</td>
                  <td className="px-3 py-1">
                    {row.insuranceClass?.replaceAll("_", " ") || "—"}
                  </td>
                  <td className="px-3 py-1">
                    {row.vehicleNumber
                      ? `${row.vehicleNumber} · ${row.vehicleCategory || ""}`
                      : "—"}
                  </td>
                  <td className="px-3 py-1">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${row.policyStatus === "ACTIVE" ? "bg-[#e4f1f7] text-[#075778]" : row.policyStatus === "EXPIRED" ? "bg-[#f1f3f4] text-[#5c7481]" : "bg-[#ffdad6] text-[#93000a]"}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${row.policyStatus === "ACTIVE" ? "bg-[#075778]" : row.policyStatus === "EXPIRED" ? "bg-[#66808e]" : "bg-[#ba1a1a]"}`}
                      />
                      {row.policyStatus || "—"}
                    </span>
                  </td>
                  <td className="px-3 py-1">{money(row.outstandingBalance)}</td>
                </tr>
              ))}
              {!loading && statusRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-[#5c7481]">
                    No status rows match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <TablePagination
            page={page}
            totalPages={totalPages}
            total={statusRows.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            loading={loading}
          />
        )}
      </section>
    </div>
  );
};
