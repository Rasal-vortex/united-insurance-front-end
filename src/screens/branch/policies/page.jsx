import { useState, useEffect } from "react";
import { policyService } from "@/services/policy-service";
import { insurerService } from "@/services/insurer-service";
import { customerService } from "@/services/customer-service";
import toast from "react-hot-toast";
import { formatCurrency, formatDate, getDaysLeft } from "@/lib/utils";
import { CreatePolicyDialog } from "@/components/dialogs/create-policy-dialog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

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
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [editForm, setEditForm] = useState({
    policyNumber: "",
    insurerType: "UNITED",
    insurerId: "",
    product: "",
    premium: "",
    startDate: "",
    expiryDate: "",
    status: "",
    insuranceClass: "FIRST_CLASS",
    vehicleNumber: "",
    vehicleType: "",
    amountPartOne: "",
    amountPartTwo: "",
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
  }, [policyId]);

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
  const activePolicyCount = policies.filter(
    (policy) => policy.status === "ACTIVE",
  ).length;
  const visiblePremium = policies.reduce(
    (sum, policy) => sum + (Number(policy.premium) || 0),
    0,
  );
  const expiringSoonCount = policies.filter((policy) => {
    const days = getDaysLeft(policy.expiryDate);
    return (
      policy.status === "ACTIVE" && days !== null && days > 0 && days <= 30
    );
  }).length;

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
        product: detail.product ?? "",
        premium: detail.premium ?? "",
        startDate: detail.startDate
          ? String(detail.startDate).slice(0, 10)
          : "",
        expiryDate: detail.expiryDate
          ? String(detail.expiryDate).slice(0, 10)
          : "",
        status: detail.status ?? "ACTIVE",
        insuranceClass: detail.insuranceClass ?? "FIRST_CLASS",
        vehicleNumber: detail.vehicleNumber ?? "",
        vehicleType: detail.vehicleType ?? "",
        amountPartOne: detail.amountPartOne ?? "",
        amountPartTwo: detail.amountPartTwo ?? "",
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
      if (
        !editForm.policyNumber ||
        !editForm.product ||
        !editForm.premium ||
        !editForm.startDate ||
        !editForm.expiryDate
      ) {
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
      if ((editForm.amountPartOne === "") !== (editForm.amountPartTwo === ""))
        throw new Error("Enter both premium parts, or leave both blank.");
      if (
        editForm.amountPartOne !== "" &&
        Math.round(
          (Number(editForm.amountPartOne) + Number(editForm.amountPartTwo)) *
            100,
        ) !== Math.round(Number(editForm.premium) * 100)
      )
        throw new Error("Premium parts must add up to the policy premium.");
      const payload = {
        policyNumber: editForm.policyNumber,
        product: editForm.product,
        premium: Number(editForm.premium),
        startDate: new Date(editForm.startDate).toISOString(),
        expiryDate: new Date(editForm.expiryDate).toISOString(),
        status: editForm.status,
        insuranceClass: editForm.insuranceClass,
        ...(editForm.insuranceClass === "FIRST_CLASS"
          ? {
              vehicleNumber: editForm.vehicleNumber.trim(),
              vehicleType: editForm.vehicleType.trim(),
            }
          : { vehicleNumber: null, vehicleType: null, vehicleDetails: null }),
        ...(editForm.amountPartOne !== "" && editForm.amountPartTwo !== ""
          ? {
              amountPartOne: Number(editForm.amountPartOne),
              amountPartTwo: Number(editForm.amountPartTwo),
            }
          : { amountPartOne: null, amountPartTwo: null }),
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

  const handleExportCSV = () => {
    const headers = [
      "Policy Number",
      "Customer",
      "Insurer",
      "Product",
      "Type",
      "Premium",
      "Start Date",
      "Expiry Date",
      "Status",
    ];
    const rows = policies.map((p) => [
      p.policyNumber,
      p.customerId ? "Linked customer" : "",
      p.insurer,
      p.product,
      p.premium,
      p.startDate,
      p.expiryDate,
      p.status,
    ]);
    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${c}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `policies_export_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getProductIcon = (product) => {
    const p = product.toLowerCase();
    if (p.includes("auto") || p.includes("motor")) return "directions_car";
    if (p.includes("property") || p.includes("commercial")) return "apartment";
    if (p.includes("life")) return "favorite";
    if (p.includes("marine") || p.includes("cargo")) return "local_shipping";
    if (p.includes("health")) return "health_and_safety";
    if (p.includes("cyber") || p.includes("liability")) return "security";
    if (p.includes("home") || p.includes("condo")) return "home";
    return "policy";
  };

  const getStatusBadge = (status) => {
    if (status === "ACTIVE") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#075778]/10 text-[#075778] uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-[#075778]" />
          Active
        </span>
      );
    }
    if (status === "EXPIRED") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#e4f1f7] text-[#5c7481] uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-[#66808e]" />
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
    ["product", "Product", "text"],
    ["premium", "Premium / fixed amount (₹)", "number"],
    ["startDate", "Start Date", "date"],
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
      ["Product", policyDetail?.product],
      ["Insurance class", insuranceClass?.replaceAll("_", " ") || "—"],
      [
        "Premium",
        policyDetail?.premium != null
          ? formatCurrency(policyDetail.premium)
          : null,
      ],
      [
        "Premium part one",
        policyDetail?.amountPartOne != null
          ? formatCurrency(policyDetail.amountPartOne)
          : null,
      ],
      [
        "Premium part two",
        policyDetail?.amountPartTwo != null
          ? formatCurrency(policyDetail.amountPartTwo)
          : null,
      ],
      ...(normalizedInsuranceClass === "FIRST_CLASS"
        ? [
            ["Vehicle number", policyDetail?.vehicleNumber],
            ["Vehicle type", policyDetail?.vehicleType],
          ]
        : []),
      [
        "Start date",
        policyDetail?.startDate ? formatDate(policyDetail.startDate) : null,
      ],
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
            </>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="px-4 py-5 lg:px-8 flex flex-col gap-4 w-full max-w-[1500px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1 text-[#5c7481] text-[11px] uppercase tracking-wider font-semibold">
            <span
              className="hover:text-[#183d50] cursor-pointer"
              onClick={() => onNavigate("/branch/policies")}
            >
              Home
            </span>
            <span className="material-symbols-outlined text-[13px]">
              chevron_right
            </span>
            <span className="text-[#183d50] font-bold">Policies</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <h1 className="text-2xl font-bold text-[#183d50] tracking-tight">
              Policies Management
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
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#f4f8fb] hover:bg-[#e4f1f7] text-[#183d50] text-xs font-semibold rounded-lg shadow-xs transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-[#5c7481]">
              file_download
            </span>
            <span>Export CSV</span>
          </button>
          {isBranch && (
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#075778] hover:opacity-95 text-[#ffffff] text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                add_circle
              </span>
              <span>+ Create Policy</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-xs border border-[#e4edf2] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#5c7481] uppercase tracking-wider font-bold">
              Active Book Volume
            </span>
            <div className="w-7 h-7 rounded-lg bg-[#f4f8fb] flex items-center justify-center text-[#183d50]">
              <span className="material-symbols-outlined text-[18px]">
                verified_user
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl text-[#183d50] font-bold tracking-tight tabular-nums">
              {activePolicyCount}
            </span>
            <span className="text-[11px] text-[#075778] bg-[#e4edf2] px-2 py-0.5 rounded-md font-bold">
              On this page
            </span>
          </div>
          <div className="mt-2 text-[#5c7481] text-[11px]">
            Active policies in current results
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-xs border border-[#e4edf2] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#5c7481] uppercase tracking-wider font-bold">
              Gross Written Prem.
            </span>
            <div className="w-7 h-7 rounded-lg bg-[#f4f8fb] flex items-center justify-center text-[#183d50]">
              <span className="material-symbols-outlined text-[18px]">
                monetization_on
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl text-[#183d50] font-bold tracking-tight tabular-nums">
              {formatCurrency(visiblePremium)}
            </span>
            <span className="text-[11px] text-[#075778] bg-[#e4edf2] px-2 py-0.5 rounded-md font-bold">
              On this page
            </span>
          </div>
          <div className="mt-2 text-[#5c7481] text-[11px]">
            Premium total in current results
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-xs border border-[#e4edf2] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#5c7481] uppercase tracking-wider font-bold">
              Expiring in 30 Days
            </span>
            <div className="w-7 h-7 rounded-lg bg-[#ffdad6] flex items-center justify-center text-[#93000a]">
              <span className="material-symbols-outlined text-[18px]">
                notification_important
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl text-[#183d50] font-bold tracking-tight tabular-nums">
              {expiringSoonCount}
            </span>
            <span className="text-[11px] text-[#93000a] bg-[#ffdad6] px-2 py-0.5 rounded-md font-bold">
              On this page
            </span>
          </div>
          <div className="mt-2 text-[#5c7481] text-[11px]">
            Active policies expiring within 30 days
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-xs border border-[#e4edf2] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#5c7481] uppercase tracking-wider font-bold">
              Lapse Rate
            </span>
            <div className="w-7 h-7 rounded-lg bg-[#f4f8fb] flex items-center justify-center text-[#183d50]">
              <span className="material-symbols-outlined text-[18px]">
                trending_down
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl text-[#183d50] font-bold tracking-tight tabular-nums">
              —
            </span>
            <span className="text-[11px] text-[#075778] bg-[#e4edf2] px-2 py-0.5 rounded-md font-bold">
              Not returned
            </span>
          </div>
          <div className="mt-2 text-[#5c7481] text-[11px]">
            Lapse rate is not provided by the policies API
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-xs border border-[#e4edf2] flex flex-col overflow-hidden">
        <div className="p-4 flex flex-col gap-4 border-b border-[#e4edf2]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-1 bg-[#f4f8fb] p-1 rounded-lg self-start">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("ALL");
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "ALL"
                    ? "bg-white text-[#183d50] shadow-xs"
                    : "text-[#5c7481] hover:text-[#183d50]"
                }`}
              >
                All Policies{" "}
                <span className="ml-1 text-[#66808e] text-[11px] font-normal">
                  ({activeTab === "ALL" ? total : policies.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("ACTIVE");
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "ACTIVE"
                    ? "bg-white text-[#183d50] shadow-xs"
                    : "text-[#5c7481] hover:text-[#183d50]"
                }`}
              >
                ACTIVE{" "}
                <span className="ml-1 text-[#075778] text-[11px] font-medium">
                  {activeTab === "ACTIVE"
                    ? total
                    : policies.filter((p) => p.status === "ACTIVE").length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("EXPIRED");
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "EXPIRED"
                    ? "bg-white text-[#183d50] shadow-xs"
                    : "text-[#5c7481] hover:text-[#183d50]"
                }`}
              >
                EXPIRED{" "}
                <span className="ml-1 text-[#66808e] text-[11px] font-medium">
                  {activeTab === "EXPIRED"
                    ? total
                    : policies.filter((p) => p.status === "EXPIRED").length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("CANCELLED");
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === "CANCELLED"
                    ? "bg-white text-[#183d50] shadow-xs"
                    : "text-[#5c7481] hover:text-[#183d50]"
                }`}
              >
                CANCELLED{" "}
                <span className="ml-1 text-[#ba1a1a] text-[11px] font-medium">
                  {activeTab === "CANCELLED"
                    ? total
                    : policies.filter((p) => p.status === "CANCELLED").length}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[#5c7481] text-xs font-medium">
              <button
                type="button"
                onClick={fetchPolicies}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-[#f4f8fb] hover:bg-[#e4f1f7] rounded-lg text-[#183d50] transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">
                  refresh
                </span>
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
            <div className="md:col-span-5 relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-[#66808e] text-lg">
                search
              </span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search by policy number, customer name, insurer..."
                className="w-full pl-9 pr-3 py-2 bg-[#f4f8fb] rounded-lg text-xs text-[#183d50] placeholder:text-[#66808e] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#075778] border border-[#d8e5ec] transition-all"
              />
            </div>

            <div className="md:col-span-3 relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-[#5c7481] text-lg">
                corporate_fare
              </span>
              <select
                value={selectedInsurer}
                onChange={(e) => {
                  setSelectedInsurer(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-9 pr-8 py-2 bg-[#f4f8fb] rounded-lg text-xs text-[#183d50] focus:outline-none focus:bg-white border border-[#d8e5ec] appearance-none cursor-pointer"
              >
                <option value="">All Insurers (Institutional)</option>
                {insurerOptions.map((insurer) => (
                  <option key={insurer} value={insurer}>
                    {insurer}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-2.5 pointer-events-none text-[#5c7481] text-[18px]">
                expand_more
              </span>
            </div>

            <div className="md:col-span-3 relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-[#5c7481] text-lg">
                calendar_today
              </span>
              <input
                type="text"
                readOnly
                value="Date range not provided by API"
                className="w-full pl-9 pr-8 py-2 bg-[#f4f8fb] rounded-lg text-xs text-[#183d50] border border-[#d8e5ec] cursor-pointer focus:outline-none"
              />
              <span className="material-symbols-outlined absolute right-2.5 pointer-events-none text-[#5c7481] text-[18px]">
                date_range
              </span>
            </div>

            <div className="md:col-span-1 flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                title="Clear all filters"
                className="w-full h-9 flex items-center justify-center bg-[#f4f8fb] hover:bg-[#e4f1f7] text-[#5c7481] hover:text-[#183d50] rounded-lg border border-[#d8e5ec] transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">
                  filter_alt_off
                </span>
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
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f8fb]/70 text-[#5c7481] text-[11px] font-bold uppercase tracking-wider h-10 select-none border-b border-[#e4edf2]">
                <th className="px-3 py-2">Policy Number</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2 text-right">Premium / amount</th>
                <th className="px-3 py-2">Expiry Date</th>
                <th className="px-3 py-2">Status</th>
                <th className="pr-4 pl-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4edf2] text-xs text-[#183d50]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#66808e]">
                    <span className="material-symbols-outlined text-3xl animate-spin text-[#075778]">
                      refresh
                    </span>
                    <p className="mt-2 text-xs">
                      Loading underwritten policy ledger...
                    </p>
                  </td>
                </tr>
              ) : visiblePolicies.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#66808e]">
                    <span className="material-symbols-outlined text-4xl text-[#66808e]">
                      search_off
                    </span>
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
                          <span className="material-symbols-outlined text-[14px] text-[#66808e] opacity-0 group-hover:opacity-100 transition-opacity">
                            open_in_new
                          </span>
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
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5 text-[#183d50]">
                          <span className="material-symbols-outlined text-[16px] text-[#66808e]">
                            {getProductIcon(p.product)}
                          </span>
                          <span>{p.product}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-[#183d50] tabular-nums">
                        {formatCurrency(p.premium)}{" "}
                        <span className="text-[10px] text-[#66808e] font-normal">
                          / yr
                        </span>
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
                            <span className="material-symbols-outlined text-[18px]">
                              more_vert
                            </span>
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
                                <span className="material-symbols-outlined text-[16px] text-[#5c7481]">
                                  visibility
                                </span>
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
                                  <span className="material-symbols-outlined text-[16px] text-[#5c7481]">
                                    edit
                                  </span>
                                  <span>Edit Policy</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenDropdownId(null);
                                  onNavigate("/branch/documents");
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#f4f8fb] transition-colors"
                              >
                                <span className="material-symbols-outlined text-[16px] text-[#66808e]">
                                  download
                                </span>
                                <span>Download Docs</span>
                              </button>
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

          <div className="flex items-center gap-1 select-none">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#f4f8fb] text-[#5c7481] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#e4f1f7] transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">
                chevron_left
              </span>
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
              <span className="material-symbols-outlined text-[18px]">
                chevron_right
              </span>
            </button>
          </div>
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
                    Vehicle type
                    <input
                      required
                      value={editForm.vehicleType}
                      onChange={(event) =>
                        setEditForm({
                          ...editForm,
                          vehicleType: event.target.value,
                        })
                      }
                      className="rounded-lg border border-[#d8e5ec] px-3 py-2 text-sm font-normal"
                    />
                  </label>
                </>
              )}
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Premium part one
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.amountPartOne}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      amountPartOne: event.target.value,
                    })
                  }
                  className="rounded-lg border border-[#d8e5ec] px-3 py-2 text-sm font-normal"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Premium part two
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.amountPartTwo}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      amountPartTwo: event.target.value,
                    })
                  }
                  className="rounded-lg border border-[#d8e5ec] px-3 py-2 text-sm font-normal"
                />
              </label>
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
          onCreated={fetchPolicies}
        />
      )}
    </div>
  );
};
