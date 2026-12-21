import { MaterialSymbol } from "@/components/ui/material-icons";
import { useState } from "react";
import { leadService } from "@/services/lead-service";
import { useEscapeClose } from "@/hooks/use-escape-close";

export const CreateLeadDialog = ({ isOpen, onClose, onCreated }) => {
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    source: "",
    interest: "",
    status: "NEW",
    nextFollowUpAt: "",
    notes: "",
  });
  useEscapeClose(onClose, { open: isOpen, priority: 60, canClose: !submitting });

  if (!isOpen) return null;

  const update = (field) => (e) => setFormData({ ...formData, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!formData.name.trim() || !formData.phone.trim()) {
      setErrorMessage("This field is required.");
      return;
    }
    try {
      setSubmitting(true);
      const payload = Object.fromEntries(
        Object.entries(formData)
          .map(([key, value]) => [key, value.trim()])
          .filter(([, value]) => value !== ""),
      );
      if (payload.nextFollowUpAt) {
        payload.nextFollowUpAt = new Date(payload.nextFollowUpAt).toISOString();
      }
      await leadService.createLead(payload);
      onCreated();
      onClose();
    } catch (err) {
      setErrorMessage(err.message || "Failed to create lead");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-[#e4edf2] flex flex-col max-h-[90vh] overflow-hidden">

        {/* Header */}
        <div className="px-6 py-4 bg-[#f4f8fb] border-b border-[#d8e5ec] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#075778] text-[#ffffff] flex items-center justify-center">
              <MaterialSymbol className="text-lg">filter_alt</MaterialSymbol>
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#183d50] leading-tight">Add Prospect Lead</h2>
              <p className="text-[12px] text-[#5c7481]">Record inbound insurance interest into pipeline.</p>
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
        <form id="create-lead-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
          {errorMessage && (
            <div className="p-3 rounded-lg bg-[#ffdad6] border border-[#ba1a1a]/30 text-[#93000a] text-xs flex items-center gap-2">
              <MaterialSymbol className="text-base">error</MaterialSymbol>
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#183d50]">
              Contact / Business Name <span className="text-[#ba1a1a]">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={update("name")}
              placeholder="e.g., Apex Logistics East"
              required
              className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">
                Phone Number <span className="text-[#ba1a1a]">*</span>
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={update("phone")}
                placeholder="+1 (555) 000-0000"
                required
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">Email</label>
              <input
                type="email"
                value={formData.email || ""}
                onChange={update("email")}
                placeholder="lead@company.com"
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">Acquisition Source</label>
              <input
                type="text"
                value={formData.source || ""}
                onChange={update("source")}
                placeholder="e.g., Direct Inbound, Broker"
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">Pipeline Status</label>
              <select
                value={formData.status}
                onChange={update("status")}
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              >
                <option value="NEW">NEW</option>
                <option value="CONTACTED">CONTACTED</option>
                <option value="QUALIFIED">QUALIFIED</option>
                <option value="CONVERTED">CONVERTED</option>
                <option value="LOST">LOST</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#183d50]">Product / Line Interest</label>
            <input
              type="text"
              value={formData.interest || ""}
              onChange={update("interest")}
              placeholder="e.g., Commercial Fleet (24 Units), Excess Casualty"
              className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#183d50]">Next Follow-up Due Date</label>
            <input
              type="date"
              value={formData.nextFollowUpAt || ""}
              onChange={update("nextFollowUpAt")}
              className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#183d50]">Notes</label>
            <textarea
              rows={2}
              value={formData.notes || ""}
              onChange={update("notes")}
              placeholder="Requirements, budget, and underwriter timeline..."
              className="p-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white resize-none"
            />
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
            form="create-lead-form"
            disabled={submitting}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#075778] text-[#ffffff] hover:opacity-95 text-xs font-bold transition-all shadow-md disabled:opacity-50"
          >
            <MaterialSymbol className="text-base">
              {submitting ? "sync" : "check_circle"}</MaterialSymbol>
            <span>{submitting ? "Saving..." : "Create Lead"}</span>
          </button>
        </div>

      </div>
    </div>
  );
};
