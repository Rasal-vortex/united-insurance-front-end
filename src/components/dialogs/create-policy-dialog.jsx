import { useState, useEffect } from "react";
import { customerService } from "@/services/customer-service";
import { policyService } from "@/services/policy-service";
import { insurerService } from "@/services/insurer-service";
import toast from "react-hot-toast";

export const CreatePolicyDialog = ({ isOpen, onClose, onCreated }) => {
  const [customers, setCustomers] = useState([]);
  const [insurers, setInsurers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [loadingInsurers, setLoadingInsurers] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    customerId: "",
    policyNumber: "",
    insurerType: "UNITED",
    insurerId: "",
    product: "",
    premium: "",
    startDate: "",
    expiryDate: "",
    status: "ACTIVE",
    insuranceClass: "FIRST_CLASS",
    vehicleNumber: "",
    vehicleType: "",
    amountPartOne: "",
    amountPartTwo: "",
  });

  useEffect(() => {
    if (isOpen) {
      setLoadingCustomers(true);
      customerService
        .getCustomers({ limit: 50 })
        .then((res) => {
          const customerRows = Array.isArray(res?.data) ? res.data : [];
          setCustomers(customerRows);
          if (customerRows.length > 0 && !formData.customerId) {
            setFormData((prev) => ({ ...prev, customerId: customerRows[0].id }));
          }
        })
        .catch(() => {})
        .finally(() => setLoadingCustomers(false));

      setLoadingInsurers(true);
      insurerService
        .getInsurers({ page: 1, limit: 100, isActive: true })
        .then((res) => {
          setInsurers(Array.isArray(res?.data) ? res.data : []);
        })
        .catch((err) => {
          setInsurers([]);
          toast.error(err?.message || "Could not load insurers.");
        })
        .finally(() => setLoadingInsurers(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const update = (field) => (e) => setFormData({ ...formData, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.customerId) {
      toast.error("Please select a customer.");
      return;
    }
    if (!formData.policyNumber) {
      toast.error("Policy number is required.");
      return;
    }
    if (formData.insurerType === "THIRD_PARTY" && !formData.insurerId) {
      toast.error("Please select an insurer for a third-party policy.");
      return;
    }
    if (formData.insuranceClass === "FIRST_CLASS" && (!formData.vehicleNumber.trim() || !formData.vehicleType.trim())) {
      toast.error("Vehicle number and type are required for First Class policies.");
      return;
    }
    const hasPartOne = formData.amountPartOne !== "";
    const hasPartTwo = formData.amountPartTwo !== "";
    if (hasPartOne !== hasPartTwo) {
      toast.error("Enter both premium parts, or leave both blank.");
      return;
    }
    if (hasPartOne && Math.round((Number(formData.amountPartOne) + Number(formData.amountPartTwo)) * 100) !== Math.round(Number(formData.premium) * 100)) {
      toast.error("Premium parts must add up to the policy premium.");
      return;
    }
    try {
      setSubmitting(true);
      const { vehicleNumber, vehicleType, amountPartOne, amountPartTwo, insurerId, ...base } = formData;
      const payload = {
        ...base,
        ...(formData.insurerType === "THIRD_PARTY" ? { insurerId } : {}),
        premium: Number(formData.premium),
        startDate: new Date(formData.startDate).toISOString(),
        expiryDate: new Date(formData.expiryDate).toISOString(),
        ...(formData.insuranceClass === "FIRST_CLASS" ? { vehicleNumber: vehicleNumber.trim(), vehicleType: vehicleType.trim() } : {}),
        ...(hasPartOne ? { amountPartOne: Number(amountPartOne), amountPartTwo: Number(amountPartTwo) } : {}),
      };
      await policyService.createPolicy({
        ...payload,
      });
      onCreated();
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to create policy.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-[#e4edf2] flex flex-col max-h-[90vh] overflow-hidden">

        {/* Header */}
        <div className="px-6 py-4 bg-[#f4f8fb] border-b border-[#d8e5ec] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#075778] text-[#ffffff] flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">add_moderator</span>
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#183d50] leading-tight">Create Insurance Policy</h2>
              <p className="text-[12px] text-[#5c7481]">Issue a new institutional underwritten policy schedule.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#66808e] hover:bg-[#e4f1f7] hover:text-[#183d50] transition-colors"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Customer */}
            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="text-xs font-semibold text-[#183d50] flex items-center justify-between">
                <span>Customer / Insured Entity <span className="text-[#ba1a1a]">*</span></span>
                {loadingCustomers && <span className="text-[10px] text-[#66808e]">Loading clients...</span>}
              </label>
              <select
                value={formData.customerId}
                onChange={update("customerId")}
                required
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              >
                <option value="">Select Insured Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}{c.phone ? ` — ${c.phone}` : ""}
                  </option>
                ))}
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
                placeholder="e.g., POL-9021"
                required
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm font-mono text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white uppercase"
              />
            </div>

            {/* Product */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#302d36]">
                Product / vehicle category <span className="text-[#ba1a1a]">*</span>
              </label>
              <input
                type="text"
                value={formData.product}
                onChange={update("product")}
                placeholder="e.g., Two-wheeler, car, commercial"
                required
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              />
            </div>

            {/* Insurer Type */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">
                Insurance Type <span className="text-[#ba1a1a]">*</span>
              </label>
              <select
                value={formData.insurerType}
                onChange={(event) => setFormData({ ...formData, insurerType: event.target.value, insurerId: "" })}
                required
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              >
                <option value="UNITED">United</option>
                <option value="THIRD_PARTY">Third Party insurer</option>
              </select>
            </div>

            {formData.insurerType === "UNITED" ? (
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-[#183d50]">Insurer</span>
                <div className="flex h-10 items-center rounded-lg border border-[#d8e5ec] bg-[#eaf3f7] px-3 text-sm font-medium text-[#183d50]">United Insurance</div>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-[#183d50]" htmlFor="third-party-insurer">Insurer <span className="text-[#ba1a1a]">*</span></label>
                <select
                  id="third-party-insurer"
                  value={formData.insurerId}
                  onChange={update("insurerId")}
                  required
                  disabled={loadingInsurers || insurers.length === 0}
                  className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white disabled:opacity-60"
                >
                  <option value="">{loadingInsurers ? "Loading insurers..." : insurers.length ? "Select an insurer" : "No active insurers available"}</option>
                  {insurers.map((insurer) => <option key={insurer.id} value={insurer.id}>{insurer.name}</option>)}
                </select>
                {!loadingInsurers && insurers.length === 0 && <span className="text-[11px] text-[#ba1a1a]">Ask an administrator to add an active insurer first.</span>}
              </div>
            )}

            {/* Premium */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">Insurance class <span className="text-[#ba1a1a]">*</span></label>
              <select value={formData.insuranceClass} onChange={(event) => setFormData({ ...formData, insuranceClass: event.target.value, vehicleNumber: "", vehicleType: "" })} required className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50]"><option value="FIRST_CLASS">First Class</option><option value="THIRD_PARTY">Third Party</option></select>
            </div>
            {formData.insuranceClass === "FIRST_CLASS" && <>
              <div className="flex flex-col gap-1"><label className="text-xs font-semibold text-[#183d50]">Vehicle number *</label><input value={formData.vehicleNumber} onChange={update("vehicleNumber")} required placeholder="e.g. ABC-1234" className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm" /></div>
              <div className="flex flex-col gap-1"><label className="text-xs font-semibold text-[#183d50]">Vehicle type *</label><input value={formData.vehicleType} onChange={update("vehicleType")} required placeholder="Car, motorcycle..." className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm" /></div>
            </>}
            {/* Premium */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">
                Annual Premium (₹) <span className="text-[#ba1a1a]">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.premium}
                onChange={(e) => setFormData({ ...formData, premium: Number(e.target.value) })}
                placeholder="Enter premium"
                required
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm font-mono text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              />
            </div>

            <div className="sm:col-span-2 rounded-lg border border-[#d8e5ec] bg-[#fbfafc] p-3">
              <p className="text-xs font-semibold text-[#183d50]">Optional premium breakdown</p>
              <p className="mt-1 text-[11px] text-[#5c7481]">These parts must total the premium; they are not separate payments.</p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <input aria-label="Premium part one" type="number" min="0" step="0.01" value={formData.amountPartOne} onChange={update("amountPartOne")} placeholder="Part one" className="h-10 rounded-lg border border-[#d8e5ec] bg-white px-3 text-sm" />
                <input aria-label="Premium part two" type="number" min="0" step="0.01" value={formData.amountPartTwo} onChange={update("amountPartTwo")} placeholder="Part two" className="h-10 rounded-lg border border-[#d8e5ec] bg-white px-3 text-sm" />
              </div>
            </div>

            {/* Status */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">Initial Status</label>
              <select
                value={formData.status}
                onChange={update("status")}
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            {/* Start Date */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">
                Effective Start Date <span className="text-[#ba1a1a]">*</span>
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={update("startDate")}
                required
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              />
            </div>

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
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#075778] text-[#ffffff] hover:opacity-95 text-xs font-bold transition-all shadow-md disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-base">
              {submitting ? "sync" : "add_circle"}
            </span>
            <span>{submitting ? "Provisioning..." : "+ Issue Policy"}</span>
          </button>
        </div>

      </div>
    </div>
    </>
  );
};
