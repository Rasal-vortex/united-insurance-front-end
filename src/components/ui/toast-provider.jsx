"use client";

import { useEffect } from "react";
import { Toaster } from "react-hot-toast";

export const ToastProvider = ({ children }) => {
  useEffect(() => {
    const fieldIds = new WeakMap();
    let nextFieldId = 0;
    const getErrorId = (field) => {
      if (field.id) return `${field.id}-validation-error`;
      if (!fieldIds.has(field)) fieldIds.set(field, `form-field-${++nextFieldId}-validation-error`);
      return fieldIds.get(field);
    };
    const updateFieldValidity = (field) => {
      if (field instanceof HTMLInputElement && field.type === "tel") {
        const value = field.value.trim();
        const digits = value.replace(/\D/g, "");
        const allowedCharacters = /^[\d+().\s-]+$/.test(value);
        field.setCustomValidity(
          field.required && !value
            ? "This field is required."
            : value && (!allowedCharacters || digits.length < 7 || digits.length > 15)
              ? "Please enter a valid phone number."
              : "",
        );
      } else if (
        field.required &&
        (field instanceof HTMLTextAreaElement || (field instanceof HTMLInputElement && ["text", "email", "search", "url", "password"].includes(field.type))) &&
        field.value.trim() === ""
      ) {
        field.setCustomValidity("This field is required.");
      } else {
        field.setCustomValidity("");
      }
    };
    const handleInvalid = (event) => {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;
      event.preventDefault();
      updateFieldValidity(field);
      const wrapper = field.closest(".flex.flex-col") || field.parentElement;
      if (!wrapper) return;
      const errorId = getErrorId(field);
      let message = [...wrapper.querySelectorAll("[data-validation-error]")].find((node) => node.dataset.validationError === errorId);
      if (!message) {
        message = document.createElement("span");
        message.id = errorId;
        message.dataset.validationError = errorId;
        message.className = "mt-1 text-[11px] text-[#ba1a1a]";
        message.setAttribute("role", "alert");
        wrapper.appendChild(message);
      }
      message.textContent = field.validity.valueMissing || field.validationMessage === "This field is required."
        ? "This field is required."
        : field.type === "email" && (field.validity.typeMismatch || field.validity.patternMismatch)
          ? "Please enter a valid email address."
        : field.type === "tel" && (field.validity.customError || field.validity.patternMismatch) && field.validationMessage !== "This field is required."
            ? "Please enter a valid phone number."
            : field.validationMessage || "This field is required.";
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", errorId);
    };
    const clearInvalid = (event) => {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;
      updateFieldValidity(field);
      if (!field.validity.valid) return;
      const wrapper = field.closest(".flex.flex-col") || field.parentElement;
      const errorId = getErrorId(field);
      [...(wrapper?.querySelectorAll("[data-validation-error]") || [])]
        .find((node) => node.dataset.validationError === errorId)?.remove();
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    };
    document.addEventListener("invalid", handleInvalid, true);
    document.addEventListener("input", clearInvalid, true);
    document.addEventListener("change", clearInvalid, true);
    return () => {
      document.removeEventListener("invalid", handleInvalid, true);
      document.removeEventListener("input", clearInvalid, true);
      document.removeEventListener("change", clearInvalid, true);
    };
  }, []);

  return <>{children}<Toaster position="bottom-center" toastOptions={{ duration: 5000, error: { style: { background: "#fff4f2", color: "#93000a", border: "1px solid #f2b8b5" } } }} /></>;
};
