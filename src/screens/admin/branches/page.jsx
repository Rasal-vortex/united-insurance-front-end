import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import { branchService } from "@/services/branch-service";
import { CreateBranchDialog } from "@/components/dialogs/create-branch-dialog";
import { TablePagination } from "@/components/ui/table-pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import toast from "react-hot-toast";
const PAGE_SIZE = 10;

export const BranchesPage = ({ onNavigate }) => {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebouncedValue(searchTerm);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [editingBranch, setEditingBranch] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", code: "", status: "" });
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  const fetchBranches = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiClient("/api/branches", { method: "GET", params: { page, limit: PAGE_SIZE, search: debouncedSearchTerm.trim() } });
      const rows = response?.data;
      if (!Array.isArray(rows)) {
        throw new Error("The branches response did not contain a data array.");
      }
      setBranches(rows);
      setTotal(Number(response?.meta?.total ?? rows.length));
      setTotalPages(Number(response?.meta?.totalPages ?? Math.max(1, Math.ceil(rows.length / PAGE_SIZE))));
    } catch (err) {
      setError(err?.message || "Could not load branches.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, [page, debouncedSearchTerm]);

  const query = searchTerm.trim().toLowerCase();
  const filteredBranches = searchTerm.trim() ? branches.filter((branch) =>
    [branch.name, branch.code].some((value) =>
      typeof value === "string" && value.toLowerCase().includes(query),
    ),
  ) : branches;

  const exportBranches = () => {
    const headers = ["name", "code", "status"];
    const rows = filteredBranches.map((branch) =>
      headers.map((key) => `"${String(branch[key] ?? "").replaceAll('"', '""')}"`).join(","),
    );
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "branches.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const openEdit = (branch) => {
    setEditingBranch(branch);
    setEditForm({
      name: branch.name ?? "",
      code: branch.code ?? "",
      status: branch.status ?? "",
    });
    setEditError("");
  };

  const saveBranch = async (event) => {
    event.preventDefault();
    if (!editingBranch?.id) return;
    const input = {
      name: editForm.name.trim(),
      code: editForm.code.trim(),
      status: editForm.status.trim(),
    };
    if (!input.name || !input.code || !input.status) {
      setEditError("Name, code, and status are required.");
      toast.error("Name, code, and status are required.");
      return;
    }

    setSavingEdit(true);
    setEditError("");
    try {
      const response = await branchService.updateBranch(editingBranch.id, input);
      if (response?.success === false) {
        throw new Error(response.message || "Branch update failed.");
      }
      const updatedBranch = response?.data ?? response;
      setBranches((current) => current.map((branch) =>
        branch.id === editingBranch.id ? { ...branch, ...updatedBranch } : branch,
      ));
      setEditingBranch(null);
    } catch (err) {
      setEditError(err?.message || "Could not update branch.");
      toast.error(err?.message || "Could not update branch.");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 px-4 py-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-[#5c7481]">
            <button type="button" onClick={() => onNavigate("/admin/reports")} className="hover:text-[#183d50]">Administration</button>
            <span aria-hidden="true" className="material-symbols-outlined text-xs">chevron_right</span>
            <span className="font-bold text-[#183d50]">Branches</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#183d50] lg:text-3xl">Branches</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setCreateDialogOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#075778] px-4 py-2.5 text-xs font-bold text-[#ffffff] hover:opacity-90">
            <span aria-hidden="true" className="material-symbols-outlined text-base">add</span>
            Add Branch
          </button>
          <button type="button" onClick={fetchBranches} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg bg-[#075778] px-4 py-2.5 text-xs font-bold text-[#ffffff] disabled:opacity-50">
            <span aria-hidden="true" className="material-symbols-outlined text-base">refresh</span>
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </header>

      <section className="rounded-xl border border-[#e4edf2] bg-white p-4 shadow-xs">
        <label htmlFor="branch-search" className="sr-only">Search branches by name or code</label>
        <div className="relative flex max-w-lg items-center">
          <span aria-hidden="true" className="material-symbols-outlined pointer-events-none absolute left-3 text-lg text-[#66808e]">search</span>
          <input id="branch-search" type="search" value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setPage(1); }} placeholder="Search branches by name or code..." className="w-full rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] py-2 pl-9 pr-9 text-xs text-[#183d50] placeholder:text-[#66808e] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#075778]" />
          {searchTerm && <button type="button" onClick={() => { setSearchTerm(""); setPage(1); }} aria-label="Clear branch search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#66808e] hover:bg-[#e4edf2]"><span aria-hidden="true" className="material-symbols-outlined text-base">close</span></button>}
        </div>
      </section>

      {error && <div role="alert" className="rounded-lg border border-[#ffdad6] bg-[#fff4f2] p-4 text-sm text-[#93000a]">{error}</div>}

      <section aria-label="Branches" className="overflow-hidden rounded-xl border border-[#e4edf2] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#e4edf2] px-5 py-4">
          <h2 className="text-sm font-bold text-[#183d50]">Branch directory</h2>
          {!loading && <span className="text-xs text-[#5c7481]">{total} branches</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="h-10 border-b border-[#e4edf2] bg-[#f4f8fb]/70 text-[11px] font-bold uppercase tracking-wider text-[#5c7481]">
                <th scope="col" className="px-5 py-2">Branch Name</th>
                <th scope="col" className="px-5 py-2">Code</th>
                <th scope="col" className="px-5 py-2">Status</th>
                <th scope="col" className="px-5 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4edf2] text-[#183d50]">
              {loading ? (
                <tr><td colSpan={4} className="py-10 text-center text-[#66808e]">Loading branches...</td></tr>
              ) : filteredBranches.length ? filteredBranches.map((branch) => (
                <tr key={branch.id} className="h-14 hover:bg-[#f4f8fb]/50">
                  <td className="px-5 py-3 font-semibold">{branch.name ?? "—"}</td>
                  <td className="px-5 py-3 font-mono">{branch.code ?? "—"}</td>
                  <td className="px-5 py-3"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${branch.status === "ACTIVE" ? "bg-[#e4f1f7] text-[#075778]" : "bg-[#f1f3f4] text-[#5c7481]"}`}><span className={`h-1.5 w-1.5 rounded-full ${branch.status === "ACTIVE" ? "bg-[#075778]" : "bg-[#66808e]"}`} />{branch.status ?? "—"}</span></td>
                  <td className="px-5 py-3 text-right">
                    <button type="button" onClick={() => openEdit(branch)} className="inline-flex items-center gap-1 rounded-md border border-[#d8e5ec] px-2.5 py-1.5 font-semibold text-[#183d50] hover:bg-[#f4f8fb]">
                      <span aria-hidden="true" className="material-symbols-outlined text-sm">edit</span>
                      Edit
                    </button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={4} className="py-10 text-center text-[#66808e]">{error ? "Branches could not be loaded." : "No branches found. Try another search."}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && <TablePagination page={page} totalPages={totalPages} total={total} pageSize={PAGE_SIZE} onPageChange={setPage} loading={loading} />}
      </section>

      {editingBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingEdit) setEditingBranch(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="edit-branch-title" className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="edit-branch-title" className="text-lg font-bold text-[#183d50]">Edit branch</h2>
                <p className="mt-1 text-xs text-[#5c7481]">Update branch details</p>
              </div>
              <button type="button" onClick={() => setEditingBranch(null)} disabled={savingEdit} aria-label="Close edit form" className="rounded p-1 text-[#5c7481] hover:bg-[#f4f8fb] disabled:opacity-50">
                <span aria-hidden="true" className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={saveBranch} className="flex flex-col gap-4">
              {editError && <div role="alert" className="rounded-lg border border-[#ffdad6] bg-[#fff4f2] p-3 text-sm text-[#93000a]">{editError}</div>}
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">
                Name
                <input autoFocus value={editForm.name} onChange={(event) => setEditForm((form) => ({ ...form, name: event.target.value }))} className="rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 py-2 text-sm font-normal focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#075778]" required />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">
                Code
                <input value={editForm.code} onChange={(event) => setEditForm((form) => ({ ...form, code: event.target.value }))} className="rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 py-2 font-mono text-sm font-normal focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#075778]" required />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">
                Status
                <input value={editForm.status} onChange={(event) => setEditForm((form) => ({ ...form, status: event.target.value }))} className="rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 py-2 text-sm font-normal focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#075778]" required />
              </label>
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setEditingBranch(null)} disabled={savingEdit} className="rounded-lg border border-[#d8e5ec] px-4 py-2 text-xs font-semibold text-[#183d50] disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={savingEdit} className="rounded-lg bg-[#075778] px-4 py-2 text-xs font-bold text-[#ffffff] disabled:opacity-50">{savingEdit ? "Saving..." : "Save changes"}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      <CreateBranchDialog
        isOpen={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        onCreated={fetchBranches}
      />
    </div>
  );
};
