import { MaterialSymbol } from "@/components/ui/material-icons";
import { useState } from "react";
import { branchService } from "@/services/branch-service";
import toast from "react-hot-toast";
import { useEscapeClose } from "@/hooks/use-escape-close";

export const CreateBranchDialog = ({ isOpen, onClose, onCreated }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    password: "",
    phone: "",
    email: "",
    address: "",
  });
  useEscapeClose(onClose, { open: isOpen, priority: 60, canClose: !submitting });

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFieldErrors({ name: "This field is required." });
      return;
    }
    try {
      setSubmitting(true);
      setFieldErrors({});
      await branchService.createBranch(formData);
      onCreated();
      onClose();
    } catch (err) {
      const apiErrors = err.errors || err.fieldErrors;
      const normalizedErrors = Array.isArray(apiErrors)
        ? Object.fromEntries(apiErrors.filter((item) => item?.field && item?.message).map((item) => [item.field, item.message]))
        : apiErrors && typeof apiErrors === "object"
          ? Object.fromEntries(Object.entries(apiErrors).map(([field, value]) => [field, Array.isArray(value) ? value.join(", ") : String(value)]))
          : {};
      const messages = Object.values(normalizedErrors);
      setFieldErrors({});
      toast.error(messages.length ? messages.join(" · ") : (err.message && err.message !== "Validation failed" ? err.message : "Please check the highlighted fields and try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const update = (field) => (e) => {
    setFormData({ ...formData, [field]: e.target.value });
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };
  const fieldError = (field) => fieldErrors[field] && <span role="alert" className="text-[11px] text-[#ba1a1a]">{fieldErrors[field]}</span>;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-[#183d50]/50 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
      <div className="w-full max-w-xl h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300 overflow-hidden border-l border-[#e4edf2]">

        {/* Header */}
        <div className="px-6 py-4 bg-[#f4f8fb] flex items-start justify-between border-b border-[#d8e5ec]">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <MaterialSymbol className="text-[#075778] text-xl">add_business</MaterialSymbol>
              <h2 className="text-[18px] font-bold text-[#183d50]">Create New Branch</h2>
            </div>
            <p className="text-[13px] text-[#5c7481] mt-0.5">
              Set up branch access and location details.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5c7481] hover:bg-[#d8e5ec] hover:text-[#183d50] transition-colors"
            title="Close Panel"
          >
            <MaterialSymbol className="text-xl">close</MaterialSymbol>
          </button>
        </div>

        {/* Form */}
        <form id="create-branch-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4">
          {/* Section 1 */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] uppercase tracking-wider text-[#5c7481] font-bold">1. Entity Identification</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1 sm:col-span-2">
                <label className="text-xs text-[#183d50] font-semibold flex items-center justify-between">
                  <span>Branch Name <span className="text-[#ba1a1a]">*</span></span>
                  <span className="text-[11px] text-[#66808e] font-normal">Official Legal Name</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={update("name")}
                  placeholder="e.g., Atlanta Midtown Branch"
                  required
                  className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] placeholder:text-[#66808e] focus:outline-none focus:ring-2 focus:ring-[#075778]/30 focus:bg-white transition-all"
                />
                {fieldError("name")}
              </div>
            </div>
          </div>

          <div className="h-px bg-[#e4edf2]" />

          {/* Section 2 */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] uppercase tracking-wider text-[#5c7481] font-bold">2. Provision Manager Access</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-[#183d50] font-semibold">
                  Username <span className="text-[#ba1a1a]">*</span>
                </label>
                <div className="relative flex items-center">
                  <MaterialSymbol className="absolute left-2.5 text-[#66808e] text-base pointer-events-none">person</MaterialSymbol>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={update("username")}
                    placeholder="e.g., atlanta_admin"
                    required
                    className="w-full h-10 pl-8 pr-3 bg-[#f4f8fb] border border-[#d8e5ec] text-[#183d50] placeholder:text-[#66808e] text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-[#075778]/30 focus:bg-white transition-all"
                  />
                </div>
                {fieldError("username")}
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-[#183d50] font-semibold">
                  Temporary Password <span className="text-[#ba1a1a]">*</span>
                </label>
                <div className="relative flex items-center">
                  <MaterialSymbol className="absolute left-2.5 text-[#66808e] text-base pointer-events-none">lock</MaterialSymbol>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={update("password")}
                    placeholder="••••••••••••"
                    required
                    className="w-full h-10 pl-8 pr-10 bg-[#f4f8fb] border border-[#d8e5ec] text-[#183d50] placeholder:text-[#66808e] text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-[#075778]/30 focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 text-[#5c7481] hover:text-[#183d50] transition-colors"
                  >
                    <MaterialSymbol className="text-lg">
                      {showPassword ? "visibility_off" : "visibility"}</MaterialSymbol>
                  </button>
                </div>
                {fieldError("password")}
              </div>
            </div>
            <span className="text-[11px] text-[#5c7481]">
              Manager will be prompted to reset password and configure multi-factor auth upon initial log in.
            </span>
          </div>

          <div className="h-px bg-[#e4edf2]" />

          {/* Section 3 */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] uppercase tracking-wider text-[#5c7481] font-bold">3. Contact &amp; Physical Jurisdiction</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-[#183d50] font-semibold">
                  Phone Number <span className="text-[#ba1a1a]">*</span>
                </label>
                <div className="relative flex items-center">
                  <MaterialSymbol className="absolute left-2.5 text-[#66808e] text-base pointer-events-none">call</MaterialSymbol>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={update("phone")}
                    placeholder="e.g., +1 (404) 555-0199"
                    required
                    className="w-full h-10 pl-8 pr-3 bg-[#f4f8fb] border border-[#d8e5ec] text-[#183d50] placeholder:text-[#66808e] text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-[#075778]/30 focus:bg-white transition-all"
                  />
                </div>
                {fieldError("phone")}
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-[#183d50] font-semibold">
                  Dispatch Email <span className="text-[#ba1a1a]">*</span>
                </label>
                <div className="relative flex items-center">
                  <MaterialSymbol className="absolute left-2.5 text-[#66808e] text-base pointer-events-none">mail</MaterialSymbol>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={update("email")}
                    placeholder="e.g., atlanta@unitedins.com"
                    required
                    className="w-full h-10 pl-8 pr-3 bg-[#f4f8fb] border border-[#d8e5ec] text-[#183d50] placeholder:text-[#66808e] text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-[#075778]/30 focus:bg-white transition-all"
                  />
                </div>
                {fieldError("email")}
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <label className="text-xs text-[#183d50] font-semibold">
                  Physical Office Address <span className="text-[#ba1a1a]">*</span>
                </label>
                <textarea
                  value={formData.address}
                  onChange={update("address")}
                  placeholder="Street address, suite/floor, city, state, zip code..."
                  rows={2}
                  required
                  className="p-3 bg-[#f4f8fb] border border-[#d8e5ec] text-[#183d50] placeholder:text-[#66808e] text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-[#075778]/30 focus:bg-white transition-all resize-none"
                />
                {fieldError("address")}
              </div>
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
            form="create-branch-form"
            disabled={submitting}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#075778] text-[#ffffff] hover:opacity-95 text-xs font-bold transition-all shadow-md disabled:opacity-50"
          >
            <MaterialSymbol className="text-base">
              {submitting ? "sync" : "check_circle"}</MaterialSymbol>
            <span>{submitting ? "Provisioning..." : "Create Branch"}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
