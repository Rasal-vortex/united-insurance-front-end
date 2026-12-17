import { MaterialSymbol } from "@/components/ui/material-icons";
import { useState, useEffect } from "react";
import { policyService } from "@/services/policy-service";
import { insurerService } from "@/services/insurer-service";
import { customerService } from "@/services/customer-service";
import { accountService } from "@/services/account-service";
import toast from "react-hot-toast";
import { formatCurrency, formatDate, getDaysLeft } from "@/lib/utils";
import { CreatePolicyDialog } from "@/components/dialogs/create-policy-dialog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

const vehicleCategoryOptions = [
  { value: "TWO_WHEELER", label: "Two-wheeler" },
  { value: "FOUR_WHEELER", label: "Four-wheeler" },
  { value: "COMMERCIAL", label: "Commercial" },
];
const getVehicleCategoryLabel = (value) => {
  const normalizedValue = String(value ?? "").toUpperCase();
  return (
    vehicleCategoryOptions.find((option) => option.value === normalizedValue)
      ?.label ||
    value ||
    "—"
  );
};

export const PoliciesPage = ({ onNavigate, user, policyId }) => {
  const isBranch = user?.userType === "BRANCH";
  const [policies, setPolicies] = useState([]);
  const [insurers, setInsurers] = useState([]);
  const [loadingInsurers, setLoadingInsurers] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebouncedValue(searchTerm);
  const [selectedInsurer, setSelectedInsurer] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [policyDetail, setPolicyDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailRefresh, setDetailRefresh] = useState(0);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDescription, setPaymentDescription] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [paymentValidationError, setPaymentValidationError] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);
  const [deletingPaymentId, setDeletingPaymentId] = useState(null);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [editForm, setEditForm] = useState({
    policyNumber: "",
    insurerType: "UNITED",
    insurerId: "",
    premium: "",
    expiryDate: "",
    status: "",
    insuranceClass: "FIRST_CLASS",
    vehicleNumber: "",
    vehicleType: "",
  });
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [error, setError] = useState("");

  const fetchPolicies = () => {
    setLoading(true);
    setError("");
    const params = {
      page,
      limit,
      search: debouncedSearchTerm,
      status: activeTab === "ALL" ? undefined : activeTab,
    };
    policyService
      .getPolicies(params)
      .then((res) => {
        if (!Array.isArray(res?.data))
          throw new Error(
            "The policies response did not contain a data array.",
          );
        setPolicies(res.data);
        const responseTotal = Number(
          res?.meta?.total ?? res?.pagination?.total ?? res.data.length,
        );
        setTotal(responseTotal);
        setTotalPages(
          Number(
            res?.meta?.totalPages ??
              res?.pagination?.totalPages ??
              Math.max(1, Math.ceil(responseTotal / limit)),
          ),
        );
      })
      .catch((err) => setError(err?.message || "Failed to load policies."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (policyId) return;
    fetchPolicies();
  }, [page, limit, activeTab, debouncedSearchTerm, policyId]);

  useEffect(() => {
    if (!policyId) return;
    let cancelled = false;
    setDetailLoading(true);
    setDetailError("");
    policyService
      .getPolicyById(policyId)
      .then(async (response) => {
        const detail = response?.data ?? response;
        if (
          detail?.customerId &&
          !detail?.customer?.name &&
          !detail?.customerName
        ) {
          try {
            const customerResponse = await customerService.getCustomerById(
              detail.customerId,
            );
            detail.customer = customerResponse?.data ?? customerResponse;
          } catch {
            // Keep policy details visible if the linked customer record is unavailable.
          }
        }
        if (!cancelled) setPolicyDetail(detail);
      })
      .catch((err) => {
        if (!cancelled)
          setDetailError(err?.message || "Could not load policy details.");
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [policyId, detailRefresh]);

  useEffect(() => {
    if (!isBranch) return;
    setLoadingInsurers(true);
    insurerService
      .getInsurers({ page: 1, limit: 100, isActive: true })
      .then((response) =>
        setInsurers(Array.isArray(response?.data) ? response.data : []),
      )
      .catch((err) => toast.error(err?.message || "Could not load insurers."))
      .finally(() => setLoadingInsurers(false));
  }, [isBranch]);

  const submitPolicyPayment = async (event) => {
    event.preventDefault();
    const amount = Number(paymentAmount);
    const balanceDue = Number(policyDetail?.accountSummary?.balanceDue ?? 0);
    const customerId =
      policyDetail?.customerId ||
      policyDetail?.customer?.id ||
      policyDetail?.customerDetails?.id;
    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentValidationError("Enter an amount greater than zero.");
      return;
    }
    if (amount > balanceDue) {
      setPaymentValidationError("Payment cannot exceed the balance due.");
      return;
    }
    if (!customerId || !policyId) {
      setPaymentError(
        "Customer or policy details are unavailable. Refresh and try again.",
      );
      return;
    }
    setPaymentValidationError("");
    setPaymentError("");
    setSavingPayment(true);
    try {
      const response = await accountService.createTransaction({
        customerId,
        policyId,
        type: "PAYMENT",
        amount,
        ...(paymentDescription.trim()
          ? { description: paymentDescription.trim() }
          : {}),
      });
      if (response?.success === false)
        throw new Error(response.message || "Could not record payment.");
      setPaymentOpen(false);
      setPaymentAmount("");
      setPaymentDescription("");
      setDetailRefresh((refresh) => refresh + 1);
    } catch (err) {
      const message = err?.message || "Could not record payment.";
      setPaymentError(message);
      toast.error(message);
    } finally {
      setSavingPayment(false);
    }
  };

  const deletePolicyPayment = async (entry) => {
    if (!entry?.id || entry.type !== "PAYMENT") return;
    if (!window.confirm("Permanently delete this payment entry?")) return;
    setDeletingPaymentId(entry.id);
    try {
      const response = await accountService.deleteTransaction(entry.id);
      if (response?.success === false)
        throw new Error(response.message || "Could not delete payment.");
      setDetailRefresh((refresh) => refresh + 1);
      toast.success("Payment deleted.");
    } catch (err) {
      toast.error(err?.message || "Could not delete payment.");
    } finally {
      setDeletingPaymentId(null);
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      setPage(1);
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedInsurer("");
    setActiveTab("ALL");
    setPage(1);
  };

  const visiblePolicies = selectedInsurer
    ? policies.filter((policy) => policy.insurer === selectedInsurer)
    : policies;
  const insurerOptions = [
    ...new Set(policies.map((policy) => policy.insurer).filter(Boolean)),
  ];
  const openPolicy = (policy) => onNavigate(`/branch/policies/${policy.id}`);

  const openPolicyEdit = async (policy) => {
    setEditingPolicy(policy);
    setEditError("");
    try {
      const response = await policyService.getPolicyById(policy.id);
      const detail = response?.data ?? response;
      setEditingPolicy(detail);
      setEditForm({
        policyNumber: detail.policyNumber ?? "",
        insurerType: detail.insurerType ?? "UNITED",
        insurerId: detail.insurerId ?? "",
        premium: detail.premium ?? "",
        expiryDate: detail.expiryDate
          ? String(detail.expiryDate).slice(0, 10)
          : "",
        status: detail.status ?? "ACTIVE",
        insuranceClass: detail.insuranceClass ?? "FIRST_CLASS",
        vehicleNumber: detail.vehicleNumber ?? "",
        vehicleType: detail.vehicleType ?? "",
      });
    } catch (err) {
      setEditError(err?.message || "Could not load policy details.");
    }
  };

  const savePolicyEdit = async (event) => {
    event.preventDefault();
    if (!editingPolicy?.id) return;
    setSavingEdit(true);
    setEditError("");
    try {
      if (!editForm.policyNumber || !editForm.premium || !editForm.expiryDate) {
        throw new Error("Complete all required policy fields before saving.");
      }
      if (editForm.insurerType === "THIRD_PARTY" && !editForm.insurerId) {
        throw new Error("Select an insurer for third-party policies.");
      }
      if (
        editForm.insuranceClass === "FIRST_CLASS" &&
        (!editForm.vehicleNumber.trim() || !editForm.vehicleType.trim())
      )
        throw new Error(
          "Vehicle number and type are required for First Class policies.",
        );
      const payload = {
        policyNumber: editForm.policyNumber,
        premium: Number(editForm.premium),
        expiryDate: new Date(editForm.expiryDate).toISOString(),
        status: editForm.status,
        insuranceClass: editForm.insuranceClass,
        ...(editForm.insuranceClass === "FIRST_CLASS"
          ? {
              vehicleNumber: editForm.vehicleNumber.trim(),
              vehicleType: editForm.vehicleType.trim(),
            }
          : { vehicleNumber: null }),
        ...(editForm.insurerType !== editingPolicy.insurerType ||
        (editForm.insurerType === "THIRD_PARTY" &&
          editForm.insurerId !== editingPolicy.insurerId)
          ? {
              insurerType: editForm.insurerType,
              ...(editForm.insurerType === "THIRD_PARTY"
                ? { insurerId: editForm.insurerId }
                : {}),
            }
          : {}),
      };
      const response = await policyService.updatePolicy(
        editingPolicy.id,
        payload,
      );
      if (response?.success === false)
        throw new Error(response.message || "Policy update failed.");
      setEditingPolicy(null);
      fetchPolicies();
    } catch (err) {
      setEditError(err?.message || "Could not update policy.");
      toast.error(err?.message || "Could not update policy.");
    } finally {
      setSavingEdit(false);
    }
  };

  const getStatusBadge = (status) => {
    if (status === "ACTIVE") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e8f5e9] text-[#2e7d32] uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-[#43a047]" />
          Active
        </span>
      );
    }
    if (status === "EXPIRED") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ffebee] text-[#b3261e] uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-[#d32f2f]" />
          Expired
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ffdad6] text-[#ba1a1a] uppercase">
        <span className="w-1.5 h-1.5 rounded-full bg-[#ba1a1a]" />
        Cancelled
      </span>
    );
  };

  const editFields = [
    ["policyNumber", "Policy Number", "text"],
    ["premium", "Premium / fixed amount (₹)", "number"],
    ["expiryDate", "Expiry Date", "date"],
  ];

  if (policyId) {
    const customer =
      policyDetail?.customer || policyDetail?.customerDetails || {};
    const customerName =
      [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
      customer.name ||
      customer.fullName ||
      policyDetail?.customerName;
    const insuranceClass =
      policyDetail?.insuranceClass ?? policyDetail?.insurance_class;
    const normalizedInsuranceClass = String(insuranceClass || "").toUpperCase();
    const detailRows = [
      ["Policy number", policyDetail?.policyNumber],
      ["Customer", customerName],
      ["Customer email", customer.email || policyDetail?.customerEmail],
      [
        "Customer phone",
        customer.phone || customer.phoneNumber || policyDetail?.customerPhone,
      ],
      ["Customer address", customer.address || policyDetail?.customerAddress],
      ["Insurer", policyDetail?.insurer],
      ["Insurer type", policyDetail?.insurerType?.replaceAll("_", " ")],
      ["Insurance class", insuranceClass?.replaceAll("_", " ") || "—"],
      [
        "Premium",
        policyDetail?.premium != null
          ? formatCurrency(policyDetail.premium)
          : null,
      ],
      ...(normalizedInsuranceClass === "FIRST_CLASS"
        ? [
            ["Vehicle number", policyDetail?.vehicleNumber],
            [
              "Vehicle Category",
              getVehicleCategoryLabel(policyDetail?.vehicleType),
            ],
          ]
        : []),
      [
        "Expiry date",
        policyDetail?.expiryDate ? formatDate(policyDetail.expiryDate) : null,
      ],
      ["Status", policyDetail?.status],
    ];
    return (
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-5 px-4 py-5 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate("/branch/policies")}
          className="w-fit text-sm font-semibold text-[#075778] hover:underline"
        >
          ← Back to policies
        </button>
        <section className="rounded-xl border border-[#e4edf2] bg-white p-5 shadow-sm sm:p-7">
          {detailLoading ? (
            <p className="py-12 text-center text-sm text-[#66808e]">
              Loading policy details…
            </p>
          ) : detailError ? (
            <p role="alert" className="py-8 text-sm text-[#ba1a1a]">
              {detailError}
            </p>
          ) : (
            <>
              <div className="mb-6 border-b border-[#e4edf2] pb-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#66808e]">
                  Policy details
                </p>
                <h1 className="mt-1 text-2xl font-bold text-[#183d50]">
                  {policyDetail?.policyNumber || "Policy"}
                </h1>
                <p className="mt-2 text-sm text-[#5c7481]">
                  Purchased by{" "}
                  <span className="font-semibold text-[#183d50]">
                    {customerName || "Customer details unavailable"}
                  </span>
                </p>
              </div>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
                {detailRows
                  .filter(([, value]) => value != null && value !== "")
                  .map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs font-medium text-[#66808e]">
                        {label}
                      </dt>
                      <dd className="mt-1 break-words text-sm font-semibold text-[#183d50]">
                        {value}
                      </dd>
                    </div>
                  ))}
              </dl>
              <section className="mt-8 border-t border-[#e4edf2] pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-[#183d50]">
                    Account summary
                  </h2>
                  {isBranch && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentError("");
                        setPaymentValidationError("");
                        setPaymentOpen(true);
                      }}
                      disabled={
                        Number(policyDetail?.accountSummary?.balanceDue ?? 0) <=
                        0
                      }
                      className="rounded-lg bg-[#075778] px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Record payment
                    </button>
                  )}
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    ["Balance due", policyDetail?.accountSummary?.balanceDue],
                    ["Total paid", policyDetail?.accountSummary?.totalPaid],
                    ["Credits", policyDetail?.accountSummary?.totalCredits],
                  ].map(([label, amount]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-[#d8e5ec] bg-[#f4f8fb] p-4"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#66808e]">
                        {label}
                      </p>
                      <p className="mt-2 text-xl font-bold text-[#183d50]">
                        {amount != null
                          ? formatCurrency(amount)
                          : formatCurrency(0)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="mt-8 border-t border-[#e4edf2] pt-6">
                <h2 className="mb-4 text-lg font-bold text-[#183d50]">
                  Payment history
                </h2>
                {Array.isArray(policyDetail?.accountEntries) &&
                policyDetail.accountEntries.length ? (
                  <div className="flex flex-col gap-3">
                    {[...policyDetail.accountEntries]
                      .sort(
                        (a, b) =>
                          new Date(a.createdAt).getTime() -
                          new Date(b.createdAt).getTime(),
                      )
                      .map((entry, index) => (
                        <article
                          key={
                            entry.id || `${entry.createdAt || "entry"}-${index}`
                          }
                          className="rounded-xl border border-[#e4edf2] bg-[#f9fbfc] p-4 shadow-sm"
                        >
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <span className="inline-flex rounded-full bg-[#e4f1f7] px-2.5 py-1 text-xs font-bold text-[#064968]">
                                {entry.type || "Transaction"}
                              </span>
                              <p className="mt-2 text-lg font-bold text-[#183d50]">
                                {entry.amount != null
                                  ? formatCurrency(entry.amount)
                                  : "—"}
                              </p>
                            </div>
                            <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                              <time className="text-xs text-[#66808e]">
                                {entry.createdAt
                                  ? formatDate(entry.createdAt)
                                  : "—"}
                              </time>
                              {isBranch && entry.type === "PAYMENT" && entry.id && (
                                <button
                                  type="button"
                                  onClick={() => deletePolicyPayment(entry)}
                                  disabled={deletingPaymentId === entry.id}
                                  className="rounded-md border border-[#f2b8b5] px-2.5 py-1 text-xs font-semibold text-[#93000a] hover:bg-[#fff4f2] disabled:opacity-50"
                                >
                                  {deletingPaymentId === entry.id
                                    ? "Deleting…"
                                    : "Delete payment"}
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="mt-2 whitespace-pre-wrap text-sm text-[#5c7481]">
                            {entry.description || "—"}
                          </p>
                        </article>
                      ))}
                  </div>
                ) : (
                  <p className="rounded-lg bg-[#f4f8fb] px-4 py-8 text-center text-sm text-[#66808e]">
                    No payment history for this policy.
                  </p>
                )}
              </section>
            </>
          )}
        </section>
        {paymentOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/60 p-4">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="record-payment-title"
              className="w-full max-w-md rounded-xl border border-[#e4edf2] bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2
                  id="record-payment-title"
                  className="text-lg font-bold text-[#183d50]"
                >
                  Record payment
                </h2>
                <button
                  type="button"
                  onClick={() => setPaymentOpen(false)}
                  disabled={savingPayment}
                  className="rounded px-2 py-1 text-sm text-[#5c7481] hover:bg-[#f4f8fb]"
                >
                  Close
                </button>
              </div>
              <p className="mb-4 text-sm text-[#5c7481]">
                Balance due:{" "}
                {formatCurrency(policyDetail?.accountSummary?.balanceDue ?? 0)}
              </p>
              {paymentError && (
                <p
                  role="alert"
                  className="mb-3 rounded-lg bg-[#fff4f2] p-3 text-sm text-[#93000a]"
                >
                  {paymentError}
                </p>
              )}
              <form
                onSubmit={submitPolicyPayment}
                className="flex flex-col gap-4"
              >
                <label className="text-sm font-semibold text-[#183d50]">
                  Amount received
                  <input
                    type="number"
                    min="0.01"
                    max={policyDetail?.accountSummary?.balanceDue ?? 0}
                    step="0.01"
                    required
                    value={paymentAmount}
                    onChange={(event) => {
                      const value = event.target.value;
                      setPaymentAmount(value);
                      const numericAmount = Number(value);
                      const balanceDue = Number(
                        policyDetail?.accountSummary?.balanceDue ?? 0,
                      );
                      if (value && numericAmount > balanceDue) {
                        setPaymentValidationError(
                          "Payment cannot exceed the balance due.",
                        );
                      } else if (value && numericAmount > 0) {
                        setPaymentValidationError("");
                      }
                    }}
                    aria-invalid={Boolean(paymentValidationError)}
                    aria-describedby={
                      paymentValidationError
                        ? "payment-amount-error"
                        : undefined
                    }
                    className="mt-1 w-full rounded-lg border border-[#d8e5ec] px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-[#075778]"
                  />
                  {paymentValidationError && (
                    <span
                      id="payment-amount-error"
                      className="mt-1 block text-xs font-normal text-[#ba1a1a]"
                    >
                      {paymentValidationError}
                    </span>
                  )}
                </label>
                <label className="text-sm font-semibold text-[#183d50]">
                  Description{" "}
                  <span className="font-normal text-[#66808e]">(optional)</span>
                  <textarea
                    value={paymentDescription}
                    onChange={(event) =>
                      setPaymentDescription(event.target.value)
                    }
                    rows="3"
                    className="mt-1 w-full rounded-lg border border-[#d8e5ec] px-3 py-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-[#075778]"
                  />
                </label>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentOpen(false)}
                    disabled={savingPayment}
                    className="rounded-lg border border-[#d8e5ec] px-4 py-2 text-sm font-semibold text-[#183d50] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPayment}
                    className="rounded-lg bg-[#075778] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {savingPayment ? "Saving…" : "Submit payment"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="px-4 py-5 lg:px-8 flex flex-col gap-4 w-full max-w-[1500px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2 mt-1">
            <h1 className="text-2xl font-bold text-[#183d50] tracking-tight">
              Policies
            </h1>
            <span className="bg-[#e4f1f7] text-[#164156] text-xs px-2.5 py-0.5 rounded-full font-bold">
              {total.toLocaleString()} Records
            </span>
          </div>
          {/* <p className="text-xs text-[#5c7481]">
            Manage, track, and filter active, expired, and cancelled insurance contracts across underwriters.
          </p> */}
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          {isBranch && (
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#075778] hover:opacity-95 text-[#ffffff] text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
            >
              <MaterialSymbol className="text-[18px]">
                add_circle
              </MaterialSymbol>
              <span>Create Policy</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-xs border border-[#e4edf2] flex flex-col overflow-hidden">
        <div className="p-4 flex flex-col gap-4 border-b border-[#e4edf2]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
            <div className="md:col-span-5 relative flex items-center">
              <MaterialSymbol className="absolute left-3 text-[#66808e] text-lg">
                search
              </MaterialSymbol>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search policy number, customer or insurer..."
                className="h-10 w-full pl-9 pr-9 bg-[#f4f8fb] rounded-lg text-xs text-[#183d50] placeholder:text-[#66808e] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#075778] border border-[#d8e5ec] transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setPage(1);
                  }}
                  aria-label="Clear policy search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#66808e] hover:bg-[#e4edf2]"
                >
                  <MaterialSymbol aria-hidden="true" className="text-base">
                    close
                  </MaterialSymbol>
                </button>
              )}
            </div>

            <div className="md:col-span-3 relative flex items-center">
              <MaterialSymbol className="absolute left-3 text-[#5c7481] text-lg">
                corporate_fare
              </MaterialSymbol>
              <select
                value={selectedInsurer}
                onChange={(e) => {
                  setSelectedInsurer(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full pl-9 pr-8 bg-[#f4f8fb] rounded-lg text-xs text-[#183d50] focus:outline-none focus:bg-white border border-[#d8e5ec] appearance-none cursor-pointer"
              >
                <option value="">All Insurers</option>
                {insurerOptions.map((insurer) => (
                  <option key={insurer} value={insurer}>
                    {insurer}
                  </option>
                ))}
              </select>
              <MaterialSymbol className="absolute right-2.5 pointer-events-none text-[#5c7481] text-[18px]">
                expand_more
              </MaterialSymbol>
            </div>

            <div className="md:col-span-3 relative flex items-center">
              <MaterialSymbol className="absolute left-3 text-[#5c7481] text-lg">
                filter_alt
              </MaterialSymbol>
              <select
                value={activeTab}
                onChange={(event) => {
                  setActiveTab(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter policies by status"
                className="h-10 w-full pl-9 pr-8 bg-[#f4f8fb] rounded-lg text-xs text-[#183d50] focus:outline-none focus:bg-white border border-[#d8e5ec] appearance-none cursor-pointer"
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="EXPIRED">Expired</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <MaterialSymbol className="absolute right-2.5 pointer-events-none text-[#5c7481] text-[18px]">
                expand_more
              </MaterialSymbol>
            </div>

            <div className="md:col-span-1 flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                title="Clear all filters"
                aria-label="Clear all filters"
                className="h-10 w-full flex items-center justify-center bg-[#f4f8fb] hover:bg-[#e4f1f7] text-[#5c7481] hover:text-[#183d50] rounded-lg border border-[#d8e5ec] transition-colors"
              >
                <MaterialSymbol className="text-[18px]">
                  filter_alt_off
                </MaterialSymbol>
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 mt-3 rounded-lg border border-[#ba1a1a]/30 bg-[#ffdad6] px-3 py-2 text-xs text-[#93000a]"
          >
            {error}
          </div>
        )}

        <div className="overflow-x-auto w-full">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f8fb]/70 text-[#5c7481] text-[11px] font-bold uppercase tracking-wider h-10 select-none border-b border-[#e4edf2]">
                <th className="px-3 py-2">Policy Number</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2 ">Premium</th>
                <th className="px-3 py-2">Expiry Date</th>
                <th className="px-3 py-2">Status</th>
                <th className="pr-4 pl-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4edf2] text-xs text-[#183d50]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#66808e]">
                    <MaterialSymbol className="text-3xl animate-spin text-[#075778]">
                      refresh
                    </MaterialSymbol>
                    <p className="mt-2 text-xs">
                      Loading underwritten policy ledger...
                    </p>
                  </td>
                </tr>
              ) : visiblePolicies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#66808e]">
                    <MaterialSymbol className="text-4xl text-[#66808e]">
                      search_off
                    </MaterialSymbol>
                    <p className="mt-2 text-sm font-semibold text-[#183d50]">
                      No policy records found
                    </p>
                    <p className="text-xs text-[#5c7481] mt-1">
                      Try clearing filters or search criteria.
                    </p>
                  </td>
                </tr>
              ) : (
                visiblePolicies.map((p) => {
                  const daysLeft = getDaysLeft(p.expiryDate);
                  const isExpiringSoon =
                    daysLeft !== null && daysLeft > 0 && daysLeft <= 30;

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-[#f4f8fb]/50 transition-colors h-14 group"
                    >
                      <td className="px-3 py-3 font-mono font-bold text-[#183d50]">
                        <button
                          type="button"
                          onClick={() => openPolicy(p)}
                          className="flex items-center gap-1.5 text-left hover:text-[#075778] hover:underline"
                        >
                          <span>{p.policyNumber}</span>
                          <MaterialSymbol className="text-[14px] text-[#66808e] opacity-0 group-hover:opacity-100 transition-opacity">
                            open_in_new
                          </MaterialSymbol>
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-[#e4f1f7] text-[#164156] flex items-center justify-center text-[11px] font-bold">
                            {p.customerName
                              ? p.customerName.slice(0, 1).toUpperCase()
                              : "—"}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-[13px] font-semibold text-[#183d50] leading-tight truncate">
                              {p.customerName || "—"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3  font-mono font-bold text-[#183d50] tabular-nums">
                        {formatCurrency(p.premium)}{" "}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5 text-[#183d50]">
                          <span>{formatDate(p.expiryDate)}</span>
                          {isExpiringSoon && p.status === "ACTIVE" && (
                            <span
                              className="inline-flex items-center px-1.5 py-0.5 bg-[#ffdad6] text-[#ba1a1a] rounded text-[10px] font-bold"
                              title="Expiring within 30 days"
                            >
                              {daysLeft}d Left
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">{getStatusBadge(p.status)}</td>
                      <td className="pr-4 pl-3 py-3 text-right relative">
                        <div className="relative inline-block text-left">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenDropdownId(
                                openDropdownId === p.id ? null : p.id,
                              )
                            }
                            className="p-1.5 rounded-md hover:bg-[#f4f8fb] text-[#5c7481] transition-colors"
                          >
                            <MaterialSymbol className="text-[18px]">
                              more_vert
                            </MaterialSymbol>
                          </button>
                          {openDropdownId === p.id && (
                            <div className="absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-xl border border-[#e4edf2] z-30 py-1 text-left text-xs font-medium text-[#183d50] animate-in fade-in duration-100">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenDropdownId(null);
                                  openPolicy(p);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#f4f8fb] transition-colors"
                              >
                                <MaterialSymbol className="text-[16px] text-[#5c7481]">
                                  visibility
                                </MaterialSymbol>
                                <span>View Policy Details</span>
                              </button>
                              {isBranch && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenDropdownId(null);
                                    openPolicyEdit(p);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#f4f8fb] transition-colors"
                                >
                                  <MaterialSymbol className="text-[16px] text-[#5c7481]">
                                    edit
                                  </MaterialSymbol>
                                  <span>Edit Policy</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-white border-t border-[#e4edf2] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-[#5c7481] text-xs">
            <span>
              Showing{" "}
              <strong className="font-semibold text-[#183d50]">
                {(page - 1) * limit + 1}
              </strong>{" "}
              to{" "}
              <strong className="font-semibold text-[#183d50]">
                {Math.min(page * limit, total)}
              </strong>{" "}
              of{" "}
              <strong className="font-semibold text-[#183d50]">
                {total.toLocaleString()}
              </strong>{" "}
              policies
            </span>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1 select-none">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#f4f8fb] text-[#5c7481] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#e4f1f7] transition-colors"
              >
                <MaterialSymbol className="text-[18px]">
                  chevron_left
                </MaterialSymbol>
              </button>
              <button
                type="button"
                onClick={() => setPage(1)}
                className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${
                  page === 1
                    ? "bg-[#075778] text-[#ffffff] shadow-xs"
                    : "bg-[#f4f8fb] text-[#183d50] hover:bg-[#e4f1f7]"
                }`}
              >
                1
              </button>
              {totalPages > 1 && (
                <button
                  type="button"
                  onClick={() => setPage(2)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${
                    page === 2
                      ? "bg-[#075778] text-[#ffffff] shadow-xs"
                      : "bg-[#f4f8fb] text-[#183d50] hover:bg-[#e4f1f7]"
                  }`}
                >
                  2
                </button>
              )}
              {totalPages > 2 && (
                <button
                  type="button"
                  onClick={() => setPage(3)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${
                    page === 3
                      ? "bg-[#075778] text-[#ffffff] shadow-xs"
                      : "bg-[#f4f8fb] text-[#183d50] hover:bg-[#e4f1f7]"
                  }`}
                >
                  3
                </button>
              )}
              {totalPages > 4 && (
                <span className="w-8 h-8 flex items-center justify-center text-xs text-[#66808e]">
                  ...
                </span>
              )}
              {totalPages > 3 && (
                <button
                  type="button"
                  onClick={() => setPage(totalPages)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition-all ${
                    page === totalPages
                      ? "bg-[#075778] text-[#ffffff] shadow-xs"
                      : "bg-[#f4f8fb] text-[#183d50] hover:bg-[#e4f1f7]"
                  }`}
                >
                  {totalPages}
                </button>
              )}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#f4f8fb] hover:bg-[#e4f1f7] text-[#183d50] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <MaterialSymbol className="text-[18px]">
                  chevron_right
                </MaterialSymbol>
              </button>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="border-t border-[#e4edf2] px-4 py-2 text-xs text-[#93000a]"
          >
            {error}
          </div>
        )}
      </div>

      {editingPolicy && isBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/60 p-4">
          <form
            onSubmit={savePolicyEdit}
            className="w-full max-w-2xl rounded-xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Edit policy</h2>
              <button type="button" onClick={() => setEditingPolicy(null)}>
                Close
              </button>
            </div>
            {editError && (
              <p role="alert" className="mb-3 text-sm text-[#ba1a1a]">
                {editError}
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {editFields.map(([name, label, type]) => (
                <label
                  key={name}
                  className="flex flex-col gap-1 text-xs font-semibold"
                >
                  {label}
                  {type === "select" ? (
                    <select
                      required
                      value={editForm[name]}
                      onChange={(event) =>
                        setEditForm({ ...editForm, [name]: event.target.value })
                      }
                      className="rounded-lg border border-[#e7e4eb] bg-[#f7f6f8] px-3 py-2 text-sm font-normal"
                    >
                      {!["First Class", "Third Party", "Other"].includes(
                        editForm[name],
                      ) &&
                        editForm[name] && (
                          <option value={editForm[name]}>
                            {editForm[name]}
                          </option>
                        )}
                      <option value="First Class">First Class</option>
                      <option value="Third Party">Third Party</option>
                      <option value="Other">Other</option>
                    </select>
                  ) : (
                    <input
                      type={type}
                      min={type === "number" ? "0" : undefined}
                      step={type === "number" ? "0.01" : undefined}
                      required
                      value={editForm[name]}
                      onChange={(event) =>
                        setEditForm({ ...editForm, [name]: event.target.value })
                      }
                      className="rounded-lg border border-[#e7e4eb] bg-[#f7f6f8] px-3 py-2 text-sm font-normal"
                    />
                  )}
                </label>
              ))}
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Insurance Type <span className="text-[#ba1a1a]">*</span>
                <select
                  required
                  value={editForm.insurerType}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      insurerType: event.target.value,
                      insurerId: "",
                    })
                  }
                  className="rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 py-2 text-sm font-normal"
                >
                  <option value="UNITED">United</option>
                  <option value="THIRD_PARTY">Third Party insurer</option>
                </select>
              </label>
              {editForm.insurerType === "UNITED" ? (
                <div className="flex flex-col gap-1 text-xs font-semibold">
                  Insurer
                  <div className="rounded-lg border border-[#d8e5ec] bg-[#eaf3f7] px-3 py-2 text-sm font-normal">
                    United Insurance
                  </div>
                </div>
              ) : (
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  Insurer <span className="text-[#ba1a1a]">*</span>
                  <select
                    required
                    value={editForm.insurerId}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        insurerId: event.target.value,
                      })
                    }
                    className="rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 py-2 text-sm font-normal"
                  >
                    <option value="">
                      {loadingInsurers
                        ? "Loading insurers..."
                        : "Select an insurer"}
                    </option>
                    {editForm.insurerId &&
                      !insurers.some(
                        (insurer) => insurer.id === editForm.insurerId,
                      ) && (
                        <option value={editForm.insurerId}>
                          {editingPolicy?.insurer ||
                            "Previously selected insurer"}
                        </option>
                      )}
                    {insurers.map((insurer) => (
                      <option key={insurer.id} value={insurer.id}>
                        {insurer.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Insurance class
                <select
                  value={editForm.insuranceClass}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      insuranceClass: event.target.value,
                      vehicleNumber: "",
                      vehicleType: "",
                    })
                  }
                  className="rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 py-2 text-sm font-normal"
                >
                  <option value="FIRST_CLASS">First Class</option>
                  <option value="THIRD_PARTY">Third Party</option>
                </select>
              </label>
              {editForm.insuranceClass === "FIRST_CLASS" && (
                <>
                  <label className="flex flex-col gap-1 text-xs font-semibold">
                    Vehicle number
                    <input
                      required
                      value={editForm.vehicleNumber}
                      onChange={(event) =>
                        setEditForm({
                          ...editForm,
                          vehicleNumber: event.target.value,
                        })
                      }
                      className="rounded-lg border border-[#d8e5ec] px-3 py-2 text-sm font-normal"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold">
                    Vehicle Category
                    <select
                      required
                      value={editForm.vehicleType}
                      onChange={(event) =>
                        setEditForm({
                          ...editForm,
                          vehicleType: event.target.value,
                        })
                      }
                      className="rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 py-2 text-sm font-normal"
                    >
                      <option value="">Select vehicle category</option>
                      {vehicleCategoryOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Status
                <select
                  value={editForm.status}
                  onChange={(event) =>
                    setEditForm({ ...editForm, status: event.target.value })
                  }
                  className="rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 py-2 text-sm font-normal"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="EXPIRED">EXPIRED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPolicy(null)}
                className="rounded-lg border px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-[#075778] px-4 py-2 text-sm font-bold text-[#ffffff] disabled:opacity-50"
              >
                {savingEdit ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {isBranch && (
        <CreatePolicyDialog
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          onCreated={(response) => {
            const created =
              response?.data?.policy ??
              response?.data ??
              response?.policy ??
              response;
            if (created?.id) {
              onNavigate(`/branch/policies/${encodeURIComponent(created.id)}`);
            } else {
              fetchPolicies();
            }
          }}
        />
      )}
    </div>
  );
};
