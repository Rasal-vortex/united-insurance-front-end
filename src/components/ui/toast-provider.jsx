"use client";

import { useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";

export const ToastProvider = ({ children }) => {
  useEffect(() => {
    const handleInvalid = (event) => {
      const field = event.target;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;
      event.preventDefault();
      toast.error(field.validationMessage || "Please check the form fields.", { id: "native-form-validation" });
    };
    document.addEventListener("invalid", handleInvalid, true);
    return () => document.removeEventListener("invalid", handleInvalid, true);
  }, []);

  return <>{children}<Toaster position="bottom-center" toastOptions={{ duration: 5000, error: { style: { background: "#fff4f2", color: "#93000a", border: "1px solid #f2b8b5" } } }} /></>;
};
