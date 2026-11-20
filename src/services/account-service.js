import { apiClient } from "@/lib/api-client";
export const accountService = {
  getTransactions(params) { return apiClient("/api/accounts/transactions", { params }); },
  createTransaction(input) { return apiClient("/api/accounts/transactions", { method: "POST", body: JSON.stringify(input) }); },
  getCustomerLedger(customerId, params) { return apiClient(`/api/accounts/customers/${customerId}`, { params }); },
};
