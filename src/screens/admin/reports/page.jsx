import { useCallback, useEffect, useState } from "react";
import { reportService } from "@/services/report-service";
import { branchService } from "@/services/branch-service";
import { dashboardService } from "@/services/dashboard-service";

// Helpers
const unwrap = (r) => r?.data ?? r;

const rows = (r) => {
  const d = unwrap(r);
  return Array.isArray(d) ? d : d?.records ?? d?.items ?? d?.rows ?? [];
};

const getPayload = (response) => response?.data ?? response ?? null;

const getRows = (value) =>
  Array.isArray(value) ? value : value?.records ?? value?.items ?? value?.rows ?? [];

const money = (v) =>
  `₹${Number(v ?? 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const emptyFilters = {
  from: "",
  to: "",
  branchId: "",
  category: "",
  insuranceClass: "",
  status: "",
};

const dateInputValue = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getLast30Days = () => {
  const to = new Date();
  const from = new Date(to);

  from.setDate(from.getDate() - 29);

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

const renewalStatuses = [
  ["UPCOMING", "Upcoming"],
  ["DUE_SOON", "Due soon"],
  ["DUE_TODAY", "Due today"],
  ["EXPIRED", "Expired"],
  ["RENEWED", "Renewed"],
  ["NOT_RENEWED", "Not renewed"],
];

const formatCount = (value) => {
  const count = Number(value);

  return Number.isFinite(count)
    ? count.toLocaleString("en-IN")
    : "—";
};

const getStatusMetric = (reportRows, status, field = "count") => {
  const row = reportRows.find((item) => item?.status === status);

  const value = Number(
    row?.[field] ??
      row?.count ??
      row?.total ??
      row?.quantity ??
      row?.policies ??
      0
  );

  return Number.isFinite(value) ? value : 0;
};

export const ReportsPage = ({ onNavigate, user }) => {
  const isAdmin = user?.userType === "ADMIN";

  // Filters
  const [filters, setFilters] = useState(() =>
    isAdmin ? getLast30Days() : emptyFilters
  );

  // Existing report data
  const [statusRows, setStatusRows] = useState([]);
  const [financial, setFinancial] = useState(null);
  const [branches, setBranches] = useState([]);

  // Dashboard report data
  const [summary, setSummary] = useState(null);
  const [renewalReport, setRenewalReport] = useState([]);

  // UI states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter handler
  const set = (key) => (e) => {
    setFilters((current) => ({
      ...current,
      [key]: e.target.value,
    }));
  };

  // Load branches for admin
  useEffect(() => {
    if (!isAdmin) return;

    branchService
      .getBranches({ page: 1, limit: 100 })
      .then((response) => {
        setBranches(rows(response));
      })
      .catch(() => {
        setBranches([]);
      });
  }, [isAdmin]);

  // Load all report data
  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    const params = Object.fromEntries(
      Object.entries(filters)
        .filter(([, value]) => value)
        .map(([key, value]) => {
          if (key === "from") {
            return [
              key,
              new Date(`${value}T00:00:00`).toISOString(),
            ];
          }

          if (key === "to") {
            return [
              key,
              new Date(`${value}T23:59:59.999`).toISOString(),
            ];
          }

          return [key, value];
        })
    );

    try {
      // Existing reports API
      const [statusResponse, financialResponse] = await Promise.all([
        reportService.getStatus(params),

        reportService.getFinancial({
          from: params.from,
          to: params.to,
          ...(isAdmin && params.branchId
            ? { branchId: params.branchId }
            : {}),
        }),
      ]);

      setStatusRows(rows(statusResponse));
      setFinancial(unwrap(financialResponse));
    } catch (err) {
      setError(
        err?.message ||
          "Could not load reports. Check that the backend exposes the current reports API."
      );

      setStatusRows([]);
      setFinancial(null);
    }

    // Dashboard reports API
    try {
      const [summaryResponse, renewalsResponse] = await Promise.all([
        dashboardService.getReportsSummary(),
        dashboardService.getReportsRenewals(),
      ]);

      setSummary(getPayload(summaryResponse));
      setRenewalReport(getRows(getPayload(renewalsResponse)));
    } catch (err) {
      console.error("Dashboard reports loading failed:", err);

      setSummary(null);
      setRenewalReport([]);
    } finally {
      setLoading(false);
    }
  }, [filters, isAdmin]);

  // Initial load and filter changes
  useEffect(() => {
    load();
  }, [load]);

  // Financial metric card
  const metric = (label, value, isAmount = true) => (
    <article
      key={label}
      className="rounded-xl border border-[#e4edf2] bg-white p-4"
    >
      <h2 className="text-xs font-semibold text-[#5c7481]">
        {label}
      </h2>

      <p className="mt-2 text-2xl font-bold text-[#183d50]">
        {isAmount
          ? money(value)
          : Number(value ?? 0).toLocaleString("en-IN")}
      </p>
    </article>
  );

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

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-4 py-5 lg:px-8">

      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() =>
              onNavigate(
                isAdmin
                  ? "/admin/branches"
                  : "/branch/policies"
              )
            }
            className="text-xs text-[#5c7481]"
          >
            {isAdmin ? "Administration" : "Workspace"} / Reports
          </button>

          <h1 className="mt-1 text-2xl font-bold text-[#183d50]">
            Status and financial reports
          </h1>

          <p className="mt-1 text-sm text-[#5c7481]">
            Policy status, customer balances, collections, and operating
            expenses.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="rounded-lg bg-[#075778] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {loading ? "Loading…" : "Refresh reports"}
        </button>
      </header>

      {/* Filters */}
      <section
        aria-label="Report filters"
        className="grid gap-3 rounded-xl border border-[#e4edf2] bg-white p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        <label className="text-xs font-semibold">
          From
          <input
            type="date"
            value={filters.from}
            onChange={set("from")}
            className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
          />
        </label>

        <label className="text-xs font-semibold">
          To
          <input
            type="date"
            value={filters.to}
            onChange={set("to")}
            className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
          />
        </label>

        {isAdmin && (
          <label className="text-xs font-semibold">
            Branch
            <select
              value={filters.branchId}
              onChange={set("branchId")}
              className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
            >
              <option value="">All branches</option>

              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name ||
                    branch.branchName ||
                    branch.code}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="text-xs font-semibold">
          Customer category
          <select
            value={filters.category}
            onChange={set("category")}
            className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
          >
            <option value="">All</option>
            <option value="UNITED_PARTY">United Party</option>
            <option value="THIRD_PARTY">Third Party</option>
          </select>
        </label>

        <label className="text-xs font-semibold">
          Insurance class
          <select
            value={filters.insuranceClass}
            onChange={set("insuranceClass")}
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
            onChange={set("status")}
            className="mt-1 h-10 w-full rounded-lg border px-3 text-sm"
          >
            <option value="">All</option>
            <option value="ACTIVE">Active</option>
            <option value="EXPIRED">Expired</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </label>
      </section>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#f2b8b5] bg-[#fff4f2] p-3 text-sm text-[#93000a]"
        >
          {error}
        </div>
      )}

      {/* Dashboard Summary */}
      <section>
        <div className="mb-3">
          <h2 className="font-bold text-[#183d50]">
            Dashboard summary
          </h2>

          <p className="mt-1 text-xs text-[#5c7481]">
            Overall customer, lead, and policy statistics.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {summaryMetrics.map(({ key, label }) =>
            metric(
              label,
              summary?.[key] ?? summary?.data?.[key] ?? 0,
              false
            )
          )}
        </div>
      </section>

      {/* Renewal Summary */}
      <section className="overflow-hidden rounded-xl border border-[#e4edf2] bg-white">
        <div className="border-b border-[#e4edf2] p-4">
          <h2 className="font-bold text-[#183d50]">
            Renewal report
          </h2>

          <p className="mt-1 text-xs text-[#5c7481]">
            Policy renewal status overview.
          </p>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {renewalStatuses.map(([status, label]) => (
            <article
              key={status}
              className="rounded-lg border border-[#e4edf2] bg-[#f8fbfd] p-4"
            >
              <h3 className="text-xs font-semibold text-[#5c7481]">
                {label}
              </h3>

              <p className="mt-2 text-xl font-bold text-[#183d50]">
                {formatCount(
                  getStatusMetric(renewalReport, status)
                )}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Financial Totals */}
      <section>
        <div className="mb-3">
          <h2 className="font-bold text-[#183d50]">
            Financial totals
          </h2>

          <p className="mt-1 text-xs text-[#5c7481]">
            Financial summary based on selected filters.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(financialLabels).map(([key, label]) =>
            metric(label, financial?.[key])
          )}
        </div>
      </section>

      <p className="-mt-3 text-xs text-[#5c7481]">
        Net cash flow is customer payments minus recorded operating
        expenses; it is not a formal profit calculation.
      </p>

      {/* Policy and Customer Status */}
      <section className="overflow-hidden rounded-xl border border-[#e4edf2] bg-white">
        <div className="border-b border-[#e4edf2] p-4">
          <h2 className="font-bold text-[#183d50]">
            Policy and customer status
          </h2>

          <p className="mt-1 text-xs text-[#5c7481]">
            {statusRows.length} rows
            {loading ? " · updating" : ""}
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
                  "Category",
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
              {statusRows.map((r) => (
                <tr
                  key={
                    r.policyId ||
                    `${r.customerId}-${r.policyNumber}`
                  }
                  className="border-t"
                >
                  <td className="p-3 font-semibold">
                    {r.policyNumber || "—"}

                    <div className="text-xs font-normal text-[#5c7481]">
                      {money(r.amount)}
                    </div>
                  </td>

                  <td className="p-3">
                    {r.name || "—"}
                  </td>

                  <td className="p-3">
                    {r.mobileNumber || "—"}
                  </td>

                  <td className="p-3">
                    {r.customerCategory?.replaceAll("_", " ") || "—"}
                  </td>

                  <td className="p-3">
                    {r.insuranceClass?.replaceAll("_", " ") || "—"}
                  </td>

                  <td className="p-3">
                    {r.vehicleNumber
                      ? `${r.vehicleNumber} · ${r.vehicleCategory || ""}`
                      : "—"}
                  </td>

                  <td className="p-3">
                    {r.policyStatus || "—"}
                  </td>

                  <td className="p-3">
                    {money(r.outstandingBalance)}
                  </td>
                </tr>
              ))}

              {!loading && statusRows.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="p-10 text-center text-[#5c7481]"
                  >
                    No status rows match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};