import { apiClient } from "@/lib/api-client";
export const closingService = {
  getClosings(params) { return apiClient("/api/daily-closings", { params }); },
  createClosing(input) { return apiClient("/api/daily-closings", { method: "POST", body: JSON.stringify(input) }); },
  updateClosing(id, input) { return apiClient(`/api/daily-closings/${id}`, { method: "PATCH", body: JSON.stringify(input) }); },
  submitClosing(id) { return apiClient(`/api/daily-closings/${id}/submit`, { method: "POST", body: JSON.stringify({}) }); },
};
