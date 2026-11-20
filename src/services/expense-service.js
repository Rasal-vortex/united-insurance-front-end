import { apiClient } from "@/lib/api-client";
export const expenseService = {
  getExpenses(params) { return apiClient("/api/expenses", { params }); },
  createExpense(input) { return apiClient("/api/expenses", { method: "POST", body: JSON.stringify(input) }); },
  updateExpense(id, input) { return apiClient(`/api/expenses/${id}`, { method: "PATCH", body: JSON.stringify(input) }); },
  deleteExpense(id) { return apiClient(`/api/expenses/${id}`, { method: "DELETE" }); },
};
