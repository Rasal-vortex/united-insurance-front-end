import { apiClient } from "@/lib/api-client";
export const branchService = {
  async getBranches(params) {
    return apiClient("/api/branches", { method: "GET", params });
  },
  async updateBranch(id, input) {
    return apiClient(`/api/branches/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input)
    });
  },
  async createBranch(input) {
    return apiClient("/api/branches", {
      method: "POST",
      body: JSON.stringify(input)
    });
  }
};
