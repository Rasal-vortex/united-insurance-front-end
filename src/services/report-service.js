import { apiClient } from "@/lib/api-client";
export const reportService = {
  getStatus(params) { return apiClient("/api/reports/status", { params }); },
  getFinancial(params) { return apiClient("/api/reports/financial", { params }); },
};
