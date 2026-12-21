import { MaterialSymbol } from "@/components/ui/material-icons";
import { useState } from "react";
import { customerService } from "@/services/customer-service";
import toast from "react-hot-toast";
import { useEscapeClose } from "@/hooks/use-escape-close";

export const CreateCustomerDialog = ({ isOpen, onClose, onCreated }) => {
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
  });
  useEscapeClose(onClose, { open: isOpen, priority: 60, canClose: !submitting });

  if (!isOpen) return null;

  const update = (field) => (e) =>
    (setFormData({ ...formData, [field]: e.target.value }), setFieldErrors((current) => ({ ...current, [field]: "" })));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.name.trim() || !formData.phone.trim()) {
      if (!formData.name.trim()) errors.name = "This field is required.";
      if (!formData.phone.trim()) errors.phone = "This field is required.";
    }
    else if (!/^\d{10}$/.test(formData.phone)) {
      errors.phone = "Please enter a valid phone number.";
    }
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    try {
      setSubmitting(true);
      const payload = Object.fromEntries(
        Object.entries(formData).filter(
          ([, value]) => String(value ?? "").trim() !== "",
        ),
      );
      const createdCustomer = await customerService.createCustomer(payload);
      await onCreated?.(createdCustomer);
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to create customer.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#183d50]/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-[#e4edf2] flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#f4f8fb] border-b border-[#d8e5ec] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#075778] text-[#ffffff] flex items-center justify-center">
              <MaterialSymbol className="text-lg">
                person_add</MaterialSymbol>
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#183d50] leading-tight">
                Create Customer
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
          id="create-customer-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#183d50]">
              Full Name <span className="text-[#ba1a1a]">*</span>
            </label>
            <input
              id="create-customer-name"
              type="text"
              value={formData.name}
              onChange={update("name")}
              placeholder="Enter customer name"
              required
              className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
            />
            {fieldErrors.name && <span role="alert" className="text-[11px] text-[#ba1a1a]">{fieldErrors.name}</span>}
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#183d50]">
                Phone Number <span className="text-[#ba1a1a]">*</span>
              </label>
              <input
                id="create-customer-phone"
                type="tel"
                value={formData.phone}
                onChange={(event) =>
                  (setFormData({
                    ...formData,
                    phone: event.target.value.replace(/\D/g, "").slice(0, 10),
                  }), setFieldErrors((current) => ({ ...current, phone: "" })))
                }
                inputMode="numeric"
                pattern="[0-9]{10}"
                maxLength={10}
                placeholder="Enter 10 digit phone number"
                required
                aria-invalid={Boolean(fieldErrors.phone)}
                className="h-10 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-sm text-[#183d50] focus:outline-none focus:border-[#075778] focus:bg-white"
              />
              {fieldErrors.phone && <span role="alert" className="text-[11px] text-[#ba1a1a]">{fieldErrors.phone}</span>}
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
            form="create-customer-form"
            disabled={submitting}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#075778] text-[#ffffff] hover:opacity-95 text-xs font-bold transition-all shadow-md disabled:opacity-50"
          >
            <MaterialSymbol className="text-base">
              {submitting ? "sync" : "check_circle"}</MaterialSymbol>
            <span>{submitting ? "Saving..." : "Create Customer"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
