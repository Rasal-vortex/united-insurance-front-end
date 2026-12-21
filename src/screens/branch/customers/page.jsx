import { MaterialSymbol } from "@/components/ui/material-icons";
import { useEffect, useState } from "react";
import { customerService } from "@/services/customer-service";
import toast from "react-hot-toast";
import { getInitials } from "@/lib/utils";
import { CreateCustomerDialog } from "@/components/dialogs/create-customer-dialog";
import { TablePagination } from "@/components/ui/table-pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { MoreVertical, Pencil } from "@/components/ui/material-icons";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useEscapeClose } from "@/hooks/use-escape-close";

const PAGE_SIZE = 10;

export const CustomersPage = ({ onNavigate, user, customerId }) => {
  const isBranch = user?.userType === "BRANCH";
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    status: "ACTIVE",
  });
  const [editError, setEditError] = useState("");
  const [saving, setSaving] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);
  const [customerDetail, setCustomerDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  useEscapeClose(() => setEditing(null), {
    open: Boolean(editing),
    canClose: !saving,
  });

  useEffect(() => {
    if (!customerId) return;
    let cancelled = false;
    setDetailLoading(true);
    setDetailError("");
    customerService
      .getCustomerById(customerId)
      .then((response) => {
        if (!cancelled) setCustomerDetail(response?.data ?? response);
      })
      .catch((err) => {
        if (!cancelled)
          setDetailError(err?.message || "Could not load customer details.");
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [customerId]);

  const fetchCustomers = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await customerService.getCustomers({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch,
      });
      if (!Array.isArray(response?.data))
        throw new Error("Invalid customers response.");
      setCustomers(response.data);
      setTotal(Number(response?.meta?.total ?? response.data.length));
      setTotalPages(
        Number(
          response?.meta?.totalPages ??
            Math.max(1, Math.ceil(response.data.length / PAGE_SIZE)),
        ),
      );
    } catch (err) {
      setError(err?.message || "Could not load customers.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchCustomers();
  }, [debouncedSearch, page]);
  const openEdit = async (customer) => {
    setEditing(customer);
    setEditError("");
    try {
      const response = await customerService.getCustomerById(customer.id);
      const detail = response?.data ?? response;
      setEditForm({
        name: detail.name ?? "",
        phone: detail.phone ?? "",
        status: detail.status ?? "ACTIVE",
      });
    } catch (err) {
      setEditError(err?.message || "Could not load customer details.");
    }
  };
  const saveEdit = async (event) => {
    event.preventDefault();
    if (!editForm.name.trim() || !editForm.phone.trim()) {
      const message = "This field is required.";
      setEditError(message);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        status: editForm.status,
      };
      const response = await customerService.updateCustomer(
        editing.id,
        payload,
      );
      if (response?.success === false) throw new Error(response.message);
      setEditing(null);
      await fetchCustomers();
    } catch (err) {
      setEditError(err?.message || "Could not update customer.");
      toast.error(err?.message || "Could not update customer.");
    } finally {
      setSaving(false);
    }
  };
  const deleteCustomer = async (customer) => {
    if (!window.confirm(`Delete ${customer.name || "this customer"}?`)) return;
    try {
      await customerService.deleteCustomer(customer.id);
      await fetchCustomers();
    } catch (err) {
      setError(err?.message || "Could not delete customer.");
    }
  };

  if (customerId)
    return (
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-5 px-1 py-1 lg:px-3 lg:py-3">
        <button
          type="button"
          onClick={() => onNavigate("/branch/customers")}
          className="w-fit text-sm font-semibold text-[#075778] hover:underline"
        >
          ← Back to customers
        </button>
        <section className="rounded-xl border border-[#e4edf2] bg-white p-5 shadow-sm sm:p-7">
          {detailLoading ? (
            <p className="py-12 text-center text-sm text-[#66808e]">
              Loading customer details…
            </p>
          ) : detailError ? (
            <p role="alert" className="py-8 text-sm text-[#ba1a1a]">
              {detailError}
            </p>
          ) : (
            customerDetail && (
              <>
                <h1 className="text-2xl font-bold text-[#183d50]">
                  {customerDetail.name || "Customer"}
                </h1>
                <p className="mt-1 text-sm text-[#5c7481]">
                  {customerDetail.phone || "—"}
                </p>
                <h2 className="mt-7 mb-3 text-lg font-bold text-[#183d50]">
                  Policies
                </h2>
                <div className="overflow-x-auto rounded-lg border border-[#e4edf2]">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-[#f4f8fb] text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Policy Number</th>
                        <th className="px-4 py-3">Premium</th>
                        <th className="px-4 py-3">Expiry Date</th>
                        <th className="px-4 py-3">Payment Status</th>
                        <th className="px-4 py-3">Created At</th>
                      </tr>
                    </thead>
                    <tbody className="[&_tr]:transition-colors [&_tr:hover]:bg-[#f8fbfc]">
                      {(Array.isArray(customerDetail.policies)
                        ? customerDetail.policies
                        : []
                      ).length ? (
                        customerDetail.policies.map((policy) => {
                          const balanceDue =
                            policy.balanceDue == null
                              ? null
                              : Number(policy.balanceDue);
                          return (
                            <tr key={policy.id} className="border-t border-[#e8eff3]">
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onNavigate(
                                      `/branch/policies/${encodeURIComponent(policy.id)}`,
                                    )
                                  }
                                  className="font-semibold text-[#075778] hover:underline"
                                >
                                  {policy.policyNumber || "—"}
                                </button>
                              </td>
                              <td className="px-4 py-3">
                                {policy.premium != null
                                  ? formatCurrency(policy.premium)
                                  : "—"}
                              </td>
                              <td className="px-4 py-3">
                                {policy.expiryDate
                                  ? formatDate(policy.expiryDate)
                                  : "—"}
                              </td>
                              <td className="px-4 py-3">
                                {balanceDue == null ? (
                                  <span className="text-[#66808e]">
                                    Balance unavailable
                                  </span>
                                ) : balanceDue <= 0 ? (
                                  <span className="inline-flex rounded-full bg-[#e8f5e9] px-2.5 py-1 text-xs font-semibold text-[#2e7d32]">
                                    Payment complete
                                  </span>
                                ) : (
                                  <span className="font-semibold text-[#93000a]">
                                    {formatCurrency(balanceDue)} due
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {policy.createdAt
                                  ? formatDate(policy.createdAt)
                                  : "—"}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td
                            colSpan="5"
                            className="px-4 py-10 text-center text-[#66808e]"
                          >
                            This customer has no policies yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )
          )}
        </section>
      </div>
    );

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 px-1 py-1 lg:px-3 lg:py-3">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="mt-1 text-2xl font-bold">Customers</h1>
        </div>
        <div className="flex gap-2">
          {isBranch && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="rounded-lg bg-[#075778] px-4 py-2 text-xs font-bold text-[#ffffff]"
            >
              + Add Customer
            </button>
          )}
        </div>
      </header>
      <div className="relative max-w-lg">
        <MaterialSymbol
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#66808e]"
        >
          search
        </MaterialSymbol>
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search customers by name or phone..."
          aria-label="Search customers by name or phone"
          className="h-10 w-full rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] pl-9 pr-10 text-xs text-[#183d50] placeholder:text-[#66808e] transition-colors focus:border-[#075778] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#075778]"
        />
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setPage(1);
            }}
            aria-label="Clear customer search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#66808e] hover:bg-[#e4edf2]"
          >
            <MaterialSymbol aria-hidden="true" className="text-base">
              close
            </MaterialSymbol>
          </button>
        )}
      </div>
      {error && (
        <div
          role="alert"
          className="rounded bg-[#fff4f2] p-3 text-sm text-[#93000a]"
        >
          {error}
        </div>
      )}
      <section className="overflow-hidden rounded-xl border bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b bg-[#f4f8fb]/70 text-[11px] font-bold uppercase">
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="3" className="py-10 text-center">
                    Loading...
                  </td>
                </tr>
              ) : customers.length ? (
                customers.map((customer) => (
                  <tr key={customer.id} className="border-b">
                    <td className="px-5 py-1">
                      <span className="mr-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#e4f1f7] font-bold">
                        {getInitials(customer.name)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(
                            `/branch/customers/${encodeURIComponent(customer.id)}`,
                          )
                        }
                        className="font-semibold text-[#075778] hover:underline"
                      >
                        {customer.name || "—"}
                      </button>
                    </td>
                    <td className="px-5 py-1">{customer.phone || "—"}</td>
                    <td className="px-5 py-1 text-right">
                      {isBranch && (
                        <div className="relative inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(customer)}
                            aria-label={`Edit ${customer.name}`}
                            title="Edit customer"
                            className="rounded-md p-2 text-[#183d50] hover:bg-[#f4f8fb]"
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenActionId(
                                openActionId === customer.id
                                  ? null
                                  : customer.id,
                              )
                            }
                            aria-label={`More actions for ${customer.name}`}
                            aria-expanded={openActionId === customer.id}
                            aria-haspopup="menu"
                            className="rounded-md p-2 text-[#5c7481] hover:bg-[#f4f8fb]"
                          >
                            <MoreVertical size={18} aria-hidden="true" />
                          </button>
                          {openActionId === customer.id && (
                            <div
                              role="menu"
                              className="absolute right-0 top-full z-20 mt-1 min-w-32 rounded-lg border border-[#e4edf2] bg-white p-1 text-left shadow-lg"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenActionId(null);
                                  deleteCustomer(customer);
                                }}
                                className="w-full rounded px-3 py-2 text-left text-xs font-medium text-[#93000a] hover:bg-[#fff4f2]"
                              >
                                Delete customer
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="py-10 text-center text-[#66808e]">
                    No customers found. Try another search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <TablePagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            loading={loading}
          />
        )}
      </section>
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={saveEdit}
            className="w-full max-w-lg rounded-xl bg-white p-6"
          >
            <h2 className="text-lg font-bold">Edit customer</h2>
            {editError && (
              <p className="my-2 text-sm text-[#93000a]">{editError}</p>
            )}
            <label className="mt-2 block text-xs font-semibold">
              Name
              <input
                type="text"
                value={editForm.name}
                onChange={(event) =>
                  setEditForm({ ...editForm, name: event.target.value })
                }
                className="mt-1 w-full rounded border px-2 py-1 text-sm"
                required
              />
            </label>
            <label className="mt-2 block text-xs font-semibold">
              Phone
              <input
                type="tel"
                value={editForm.phone}
                onChange={(event) =>
                  setEditForm({ ...editForm, phone: event.target.value })
                }
                className="mt-1 w-full rounded border px-2 py-1 text-sm"
                required
              />
            </label>
            <label className="mt-2 block text-xs font-semibold">
              Status
              <select
                value={editForm.status}
                onChange={(event) =>
                  setEditForm({ ...editForm, status: event.target.value })
                }
                className="mt-1 w-full rounded border px-2 py-2 text-sm"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded border px-3 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="rounded bg-[#075778] px-3 py-2 text-xs font-bold text-[#ffffff]"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
      {isBranch && (
        <CreateCustomerDialog
          isOpen={createOpen}
          onClose={() => setCreateOpen(false)}
          onCreated={fetchCustomers}
        />
      )}
    </div>
  );
};
