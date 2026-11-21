import { apiClient } from "@/lib/api-client";

export const insurerService = {
  async getInsurers(params) {
    return apiClient("/api/insurers", { method: "GET", params });
  },
  async createInsurer(input) {
    return apiClient("/api/insurers", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  async updateInsurer(id, input) {
    return apiClient(`/api/insurers/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
  async deactivateInsurer(id) {
    return apiClient(`/api/insurers/${id}`, { method: "DELETE" });
  },
};
