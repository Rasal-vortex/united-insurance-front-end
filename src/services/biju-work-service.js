import { apiClient } from "@/lib/api-client";

export const bijuWorkService = {
  async getWorks(params) {
    return apiClient("/api/biju-works", { method: "GET", params });
  },
  async createWork(input) {
    return apiClient("/api/biju-works", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  async updateWork(id, input) {
    return apiClient(`/api/biju-works/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
};
