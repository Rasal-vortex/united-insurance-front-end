import { MaterialSymbol } from "@/components/ui/material-icons";
import { useState, useEffect } from "react";
import { customerService } from "@/services/customer-service";
import { policyService } from "@/services/policy-service";
import { insurerService } from "@/services/insurer-service";
import { CreateCustomerDialog } from "@/components/dialogs/create-customer-dialog";
import toast from "react-hot-toast";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useEscapeClose } from "@/hooks/use-escape-close";

const CUSTOMER_PAGE_SIZE = 20;

const vehicleTypeOptions = [
  { value: "TWO_WHEELER", label: "Two-wheeler" },
  { value: "FOUR_WHEELER", label: "Four-wheeler" },
  { value: "COMMERCIAL", label: "Commercial" },
];
const dateInputValue = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const getOneYearFromToday = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return dateInputValue(date);
};

export const CreatePolicyDialog = ({ isOpen, onClose, onCreated }) => {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const debouncedCustomerSearch = useDebouncedValue(customerSearch);
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false);
  const [customerPage, setCustomerPage] = useState(1);
  const [customerTotalPages, setCustomerTotalPages] = useState(1);
  const [loadingMoreCustomers, setLoadingMoreCustomers] = useState(false);
  const [insurers, setInsurers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [loadingInsurers, setLoadingInsurers] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [initialPaymentNativeInvalid, setInitialPaymentNativeInvalid] =
    useState(false);
  const [createCustomerOpen, setCreateCustomerOpen] = useState(false);
  const [createInsurerOpen, setCreateInsurerOpen] = useState(false);
  const [newInsurerName, setNewInsurerName] = useState("");
  const [savingInsurer, setSavingInsurer] = useState(false);
  const [formData, setFormData] = useState({
    customerId: "",
    policyNumber: "",
    insurerType: "UNITED",
    insurerId: "",
    premium: "",
    initialPayment: "",
    expiryDate: getOneYearFromToday(),
    insuranceClass: "FIRST_CLASS",
    vehicleNumber: "",
    vehicleType: "",
  });
  useEscapeClose(onClose, { open: isOpen, priority: 50, canClose: !submitting });
  useEscapeClose(() => setCreateInsurerOpen(false), {
    open: isOpen && createInsurerOpen,
    priority: 60,
    canClose: !savingInsurer,
  });

  const loadInsurers = async (preferredInsurerId = "") => {
    setLoadingInsurers(true);
    try {
      const res = await insurerService.getInsurers({
        page: 1,
        limit: 100,
        isActive: true,
      });
      const rows = Array.isArray(res?.data) ? res.data : [];
      setInsurers(rows);
      if (
        preferredInsurerId &&
        rows.some((row) => String(row.id) === String(preferredInsurerId))
      ) {
        setFormData((prev) => ({ ...prev, insurerId: preferredInsurerId }));
      }
    } catch (err) {
      setInsurers([]);
      toast.error(err?.message || "Could not load insurers.");
    } finally {
      setLoadingInsurers(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setFormData((current) => ({
        ...current,
        expiryDate: getOneYearFromToday(),
      }));
      loadInsurers();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingCustomers(true);
    setCustomerPage(1);
    customerService
      .getCustomers({
        page: 1,
        limit: CUSTOMER_PAGE_SIZE,
        search: debouncedCustomerSearch,
        sortBy: "name",
        sortOrder: "asc",
      })
      .then((response) => {
        if (cancelled) return;
        setCustomers(Array.isArray(response?.data) ? response.data : []);
        setCustomerTotalPages(Number(response?.meta?.totalPages ?? 1));
      })
      .catch((err) => {
        if (!cancelled) {
          setCustomers([]);
          toast.error(err?.message || "Could not load customers.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCustomers(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, debouncedCustomerSearch]);

  if (!isOpen) return null;

  const update = (field) => (e) => {
    setFormData({ ...formData, [field]: e.target.value });
    setValidationErrors((current) => ({ ...current, [field]: "" }));
  };
  const validationMessage = (field) =>
    validationErrors[field] && (
      <span role="alert" className="text-[11px] text-[#ba1a1a]">
        {validationErrors[field]}
      </span>
    );

  const loadMoreCustomers = async () => {
    if (loadingMoreCustomers || customerPage >= customerTotalPages) return;
    const nextPage = customerPage + 1;
    setLoadingMoreCustomers(true);
    try {
      const response = await customerService.getCustomers({
        page: nextPage,
        limit: CUSTOMER_PAGE_SIZE,
        search: debouncedCustomerSearch,
        sortBy: "name",
        sortOrder: "asc",
      });
      setCustomers((current) => [
        ...current,
        ...(Array.isArray(response?.data) ? response.data : []),
      ]);
      setCustomerPage(nextPage);
      setCustomerTotalPages(Number(response?.meta?.totalPages ?? nextPage));
    } catch (err) {
      toast.error(err?.message || "Could not load more customers.");
    } finally {
      setLoadingMoreCustomers(false);
    }
  };

  const handleCreateInsurer = async (event) => {
    event.preventDefault();
    const name = newInsurerName.trim();
    if (!name) return;
    try {
      setSavingInsurer(true);
      const created = await insurerService.createInsurer({ name });
      if (created?.success === false)
        throw new Error(created.message || "Could not create insurer.");
      const insurer =
        created?.data?.insurer ?? created?.data ?? created?.insurer ?? created;
      await loadInsurers(insurer?.id || "");
      if (insurer?.id) {
        setInsurers((current) =>
          current.some((row) => String(row.id) === String(insurer.id))
            ? current
            : [...current, insurer],
        );
        setFormData((prev) => ({ ...prev, insurerId: insurer.id }));
      }
      setNewInsurerName("");
      setCreateInsurerOpen(false);
      toast.success("Insurer created.");
    } catch (err) {
      toast.error(err?.message || "Could not create insurer.");
    } finally {
      setSavingInsurer(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.customerId) {
      errors.customerId = "This field is required.";
    }
    if (!formData.policyNumber) {
      errors.policyNumber = "This field is required.";
    }
    if (formData.insurerType === "THIRD_PARTY" && !formData.insurerId) {
      errors.insurerId = "This field is required.";
    }
    if (
      formData.insuranceClass === "FIRST_CLASS" &&
      !formData.vehicleNumber.trim()
    )
      errors.vehicleNumber = "This field is required.";
    if (!formData.vehicleType.trim())
      errors.vehicleType = "This field is required.";
    if (formData.initialPayment === "") {
      errors.initialPayment = "This field is required.";
    } else {
      const initialPayment = Number(formData.initialPayment);
      if (!Number.isFinite(initialPayment) || initialPayment < 0) {
        errors.initialPayment = "Amount received cannot be negative.";
      } else if (initialPayment > Number(formData.premium)) {
        errors.initialPayment =
          "Amount received cannot exceed the policy premium.";
      }
    }
    if (Object.keys(errors).length) {
      setValidationErrors(errors);
      return;
    }
    setValidationErrors({});
    try {
      setSubmitting(true);
      const { vehicleNumber, vehicleType, insurerId, initialPayment, ...base } =
        formData;
      const payload = {
        ...base,
        ...(formData.insurerType === "THIRD_PARTY" ? { insurerId } : {}),
        premium: Number(formData.premium),
        ...(initialPayment !== ""
          ? { initialPayment: Number(initialPayment) }
          : {}),
        expiryDate: new Date(formData.expiryDate).toISOString(),
        vehicleType: vehicleType.trim(),
        ...(formData.insuranceClass === "FIRST_CLASS"
          ? { vehicleNumber: vehicleNumber.trim() }
          : {}),
      };
      const createdPolicy = await policyService.createPolicy(payload);
      onCreated(createdPolicy);
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to create policy.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <CreateCustomerDialog
        isOpen={createCustomerOpen}
        onClose={() => setCreateCustomerOpen(false)}
        onCreated={async (createdCustomer) => {
          const customer =
            createdCustomer?.data?.customer ??
            createdCustomer?.data ??
            createdCustomer?.customer ??
            createdCustomer;
          const createdId = customer?.id;
          if (createdId) {
            setCustomers((current) =>
              current.some((row) => String(row.id) === String(createdId))
                ? current
                : [customer, ...current],
            );
            setSelectedCustomer(customer);
            setFormData((prev) => ({ ...prev, customerId: createdId }));
            setCustomerSearch("");
            setCustomerPickerOpen(false);
            setValidationErrors((current) => ({
              ...current,
              customerId: "",
            }));
          }
        }}
      />
      {createInsurerOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#183d50]/60 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#e4edf2] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#d8e5ec] bg-[#f4f8fb] px-6 py-4">
              <h2 className="text-[17px] font-bold text-[#183d50]">
                Add Insurer
              </h2>
              <button
                type="button"
                onClick={() => setCreateInsurerOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-[#66808e] hover:bg-[#e4f1f7]"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateInsurer} className="p-6">
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">
                <span>
                  Insurer name <span className="text-[#ba1a1a]">*</span>
                </span>
                <input
                  autoFocus
                  value={newInsurerName}
                  onChange={(event) => setNewInsurerName(event.target.value)}
                  required
                  placeholder="Enter insurer name"
                  className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm font-normal"
                />
              </label>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateInsurerOpen(false)}
                  className="rounded-lg border border-[#d8e5ec] px-4 py-2 text-xs font-semibold text-[#183d50]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingInsurer}
                  className="rounded-lg bg-[#075778] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {savingInsurer ? "Saving..." : "Create Insurer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
        <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-[#e4edf2] flex flex-col max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 bg-[#f4f8fb] border-b border-[#d8e5ec] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#075778] text-[#ffffff] flex items-center justify-center">
                <MaterialSymbol className="text-lg">
                  add_moderator
                </MaterialSymbol>
              </div>
              <div>
                <h2 className="text-[17px] font-bold text-[#183d50] leading-tight">
                  Create Insurance Policy
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#66808e] hover:bg-[#e4f1f7] hover:text-[#183d50] transition-colors"
            >
              <MaterialSymbol className="text-xl">close</MaterialSymbol>
            </button>
          </div>

          {/* Form */}
          <form
            id="create-policy-form"
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto p-6 flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Customer */}
              <div className="flex flex-col gap-1 sm:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="policy-customer"
                    className="text-xs font-semibold text-[#183d50]"
                  >
                    Customer <span className="text-[#ba1a1a]">*</span>
                    {loadingCustomers && (
                      <span className="ml-2 text-[10px] font-normal text-[#66808e]">
                        Loading customers...
                      </span>
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerPickerOpen(false);
                      setCreateCustomerOpen(true);
                    }}
                    className="rounded-lg border border-[#075778] px-3 py-1.5 text-xs font-semibold text-[#075778] hover:bg-[#e4f1f7]"
                  >
                    + Add Customer
                  </button>
                </div>
                <div className="relative">
                  <input
                  id="policy-customer"
                    type="search"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={customerPickerOpen}
                    aria-controls="policy-customer-options"
                    value={
                      customerPickerOpen
                        ? customerSearch
                        : selectedCustomer
                          ? `${selectedCustomer.name}${selectedCustomer.phone ? ` — ${selectedCustomer.phone}` : ""}`
                          : customerSearch
                    }
                    onFocus={() => setCustomerPickerOpen(true)}
                    onBlur={() => setCustomerPickerOpen(false)}
                    onChange={(event) => {
                      setCustomerSearch(event.target.value);
                      setSelectedCustomer(null);
                      setFormData((current) => ({ ...current, customerId: "" }));
                      setValidationErrors((current) => ({
                        ...current,
                        customerId: "",
                      }));
                      setCustomerPickerOpen(true);
                    }}
                    placeholder="Search customers by name or phone"
                    className="h-10 w-full rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm text-[#183d50] focus:border-[#075778] focus:bg-white focus:outline-none"
                  />
                  {customerPickerOpen && (
                    <div
                      id="policy-customer-options"
                      role="listbox"
                      aria-label="Matching customers"
                      className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-lg border border-[#d8e5ec] bg-white py-1 shadow-lg"
                    >
                      {loadingCustomers ? (
                        <p className="px-3 py-2 text-xs text-[#66808e]">
                          Searching customers…
                        </p>
                      ) : customers.length ? (
                        customers.map((customer) => (
                          <button
                            key={customer.id}
                            type="button"
                            role="option"
                            aria-selected={formData.customerId === customer.id}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => {
                              setSelectedCustomer(customer);
                              setFormData((current) => ({
                                ...current,
                                customerId: customer.id,
                              }));
                              setCustomerSearch("");
                              setCustomerPickerOpen(false);
                              setValidationErrors((current) => ({
                                ...current,
                                customerId: "",
                              }));
                            }}
                            className="flex w-full flex-col px-3 py-2 text-left hover:bg-[#f4f8fb] focus:bg-[#f4f8fb] focus:outline-none"
                          >
                            <span className="text-sm font-semibold text-[#183d50]">
                              {customer.name}
                            </span>
                            <span className="text-xs text-[#66808e]">
                              {customer.phone || "No phone number"}
                            </span>
                          </button>
                        ))
                      ) : (
                        <p className="px-3 py-2 text-xs text-[#66808e]">
                          No matching customers found.
                        </p>
                      )}
                      {!loadingCustomers && customerPage < customerTotalPages && (
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={loadMoreCustomers}
                          disabled={loadingMoreCustomers}
                          className="w-full border-t border-[#e4edf2] px-3 py-2 text-left text-xs font-semibold text-[#075778] hover:bg-[#f4f8fb] disabled:opacity-50"
                        >
                          {loadingMoreCustomers ? "Loading more…" : "Load more customers"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {validationMessage("customerId")}
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#183d50]">
                  Vehicle Category <span className="text-[#ba1a1a]">*</span>
                </label>
                <select
                  value={formData.vehicleType}
                  onChange={update("vehicleType")}
                  required
                  className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
                >
                  <option value="">Select vehicle category</option>
                  {vehicleTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {validationMessage("vehicleType")}
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#183d50]">
                  Vehicle Number <span className="text-[#ba1a1a]">*</span>
                </label>
                <input
                  value={formData.vehicleNumber}
                  onChange={update("vehicleNumber")}
                  required
                  placeholder="Eg- KL-0123"
                  className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm"
                />
                {validationMessage("vehicleNumber")}
              </div>

              {/* Insurer Type */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#183d50]">
                  Insurance Type <span className="text-[#ba1a1a]">*</span>
                </label>
                <select
                  value={formData.insurerType}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      insurerType: event.target.value,
                      insurerId: "",
                    })
                  }
                  required
                  className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
                >
                  <option value="UNITED">United</option>
                  <option value="THIRD_PARTY">Other</option>
                </select>
              </div>

              {formData.insurerType === "UNITED" ? (
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-[#183d50]">
                    Insurer
                  </span>
                  <div className="flex h-10 items-center rounded-lg border border-[#d8e5ec] bg-[#eaf3f7] px-3 text-sm font-medium text-[#183d50]">
                    United Insurance
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  <label
                    className="text-xs font-semibold text-[#183d50]"
                    htmlFor="third-party-insurer"
                  >
                    Insurer <span className="text-[#ba1a1a]">*</span>
                  </label>
                  <div className="flex gap-2">
                    <select
                      id="third-party-insurer"
                      value={formData.insurerId}
                      onChange={update("insurerId")}
                      required
                      disabled={loadingInsurers || insurers.length === 0}
                      className="h-10 min-w-0 flex-1 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white disabled:opacity-60"
                    >
                      <option value="">
                        {loadingInsurers
                          ? "Loading insurers..."
                          : insurers.length
                            ? "Select an insurer"
                            : "No active insurers available"}
                      </option>
                      {insurers.map((insurer) => (
                        <option key={insurer.id} value={insurer.id}>
                          {insurer.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setCreateInsurerOpen(true)}
                      className="shrink-0 rounded-lg border border-[#075778] px-3 text-xs font-semibold text-[#075778] hover:bg-[#e4f1f7]"
                    >
                      + Add Insurer
                    </button>
                  </div>
                  {!loadingInsurers && insurers.length === 0 && (
                    <span className="text-[11px] text-[#ba1a1a]">
                      Add an active insurer first using &ldquo;+ Add
                      Insurer&rdquo;.
                    </span>
                  )}
                  {validationMessage("insurerId")}
                </div>
              )}

              {/* Premium */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#183d50]">
                  Insurance class <span className="text-[#ba1a1a]">*</span>
                </label>
                <select
                  value={formData.insuranceClass}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      insuranceClass: event.target.value,
                      vehicleNumber: "",
                    })
                  }
                  required
                  className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50]"
                >
                  <option value="FIRST_CLASS">First Class</option>
                  <option value="THIRD_PARTY">Third Party</option>
                </select>
              </div>
              {/* Policy Number */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#183d50]">
                  Policy Number <span className="text-[#ba1a1a]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.policyNumber}
                  onChange={update("policyNumber")}
                  placeholder="e.g-POL-9021"
                  required
                  className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm font-mono text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white uppercase"
                />
                {validationMessage("policyNumber")}
              </div>
              {/* Premium */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#183d50]">
                  Annual Premium (₹) <span className="text-[#ba1a1a]">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.premium}
                  onChange={(e) => {
                    const premium =
                      e.target.value === "" ? "" : Number(e.target.value);
                    setFormData({ ...formData, premium });
                    if (formData.initialPayment !== "") {
                      setValidationErrors((current) => ({
                        ...current,
                        initialPayment:
                          Number(formData.initialPayment) > Number(premium)
                            ? "Amount received cannot exceed the policy premium."
                            : "",
                      }));
                    }
                  }}
                  placeholder="Enter premium"
                  required
                  className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm font-mono text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="policy-initial-payment"
                  className="text-xs font-semibold text-[#183d50]"
                >
                  Amount received
                  <span className="text-[#ba1a1a]"> *</span>
                </label>

                <input
                  id="policy-initial-payment"
                  type="number"
                  min="0"
                  max={formData.premium === "" ? undefined : formData.premium}
                  step="0.01"
                  required
                  value={formData.initialPayment}
                  onInvalid={() => setInitialPaymentNativeInvalid(true)}
                  onChange={(event) => {
                    const value = event.target.value;
                    const amount = Number(value);
                    const invalid =
                      value === "" ||
                      amount < 0 ||
                      amount > Number(formData.premium);
                    const error =
                      value === ""
                        ? ""
                        : amount < 0
                          ? "Amount received cannot be negative."
                          : amount > Number(formData.premium)
                            ? "Amount received cannot exceed the policy premium."
                            : "";
                    setFormData({ ...formData, initialPayment: value });
                    setInitialPaymentNativeInvalid(invalid);
                    setValidationErrors((current) => ({
                      ...current,
                      initialPayment: error,
                    }));
                  }}
                  aria-invalid={Boolean(
                    validationErrors.initialPayment ||
                    initialPaymentNativeInvalid,
                  )}
                  className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm font-mono text-[#183d50] focus:border-[#075778] focus:bg-white focus:outline-none"
                />
                {validationMessage("initialPayment")}
              </div>

              {/* Status */}
              {/* Expiry Date */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#183d50]">
                  Expiration Date <span className="text-[#ba1a1a]">*</span>
                </label>
                <input
                  type="date"
                  value={formData.expiryDate}
                  onChange={update("expiryDate")}
                  required
                  className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
                />
              </div>
            </div>
          </form>

          {/* Footer */}
          <div className="px-6 py-4 bg-[#f4f8fb] border-t border-[#d8e5ec] flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white border border-[#d8e5ec] text-[#183d50] text-xs font-semibold hover:bg-[#e4edf2] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-policy-form"
              disabled={submitting}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#075778] text-[#ffffff] hover:opacity-95 text-xs font-bold transition-all shadow-md disabled:opacity-50"
            >
              <MaterialSymbol className="text-base">
                {submitting ? "sync" : "add_circle"}
              </MaterialSymbol>
              <span>{submitting ? "Provisioning..." : "+ Issue Policy"}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
