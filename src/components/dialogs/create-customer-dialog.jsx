import { useState } from "react";
import { customerService } from "@/services/customer-service";
import toast from "react-hot-toast";

export const CreateCustomerDialog = ({ isOpen, onClose, onCreated }) => {
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
  });

  if (!isOpen) return null;

  const update = (field) => (e) =>
    setFormData({ ...formData, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim()) {
      toast.error("Customer name and phone number are required.");
      return;
    }
    try {
      setSubmitting(true);
      const payload = Object.fromEntries(
        Object.entries(formData).filter(
          ([, value]) => String(value ?? "").trim() !== "",
        ),
      );
      await customerService.createCustomer(payload);
      onCreated();
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to create customer.");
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
              <span className="material-symbols-outlined text-lg">
                person_add
              </span>
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#183d50] leading-tight">
                Create Customer Profile
              </h2>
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
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#183d50]">
              Full Name <span className="text-[#ba1a1a]">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={update("name")}
              placeholder="e.g., Sarah Jenkins"
              required
              className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">
                Phone Number <span className="text-[#ba1a1a]">*</span>
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={update("phone")}
                placeholder="+91 (555) 000-0000"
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
              {submitting ? "sync" : "check_circle"}
            </span>
            <span>{submitting ? "Saving..." : "Create Customer"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
