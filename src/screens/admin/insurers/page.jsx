import { MaterialSymbol } from "@/components/ui/material-icons";
import { useEffect, useState } from "react";
import { MoreVertical, Pencil, Power } from "@/components/ui/material-icons";
import toast from "react-hot-toast";
import { insurerService } from "@/services/insurer-service";
import { TablePagination } from "@/components/ui/table-pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

const PAGE_SIZE = 10;

export const InsurersPage = ({ onNavigate, user }) => {
  const isAdmin = user?.userType === "ADMIN";
  const canCreate = isAdmin || user?.userType === "BRANCH";
  const [insurers, setInsurers] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingInsurer, setEditingInsurer] = useState(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [openMenuId, setOpenMenuId] = useState("");
  const [confirmDeactivate, setConfirmDeactivate] = useState(null);

  const loadInsurers = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await insurerService.getInsurers({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch.trim(),
        ...(isAdmin ? {} : { isActive: true }),
      });
      if (!Array.isArray(response?.data)) {
        throw new Error("The insurers response did not contain a data array.");
      }
      setInsurers(response.data);
      setTotal(Number(response?.meta?.total ?? response.data.length));
      setTotalPages(
        Number(
          response?.meta?.totalPages ??
            Math.max(1, Math.ceil(response.data.length / PAGE_SIZE)),
        ),
      );
    } catch (err) {
      setError(err?.message || "Could not load insurers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsurers();
  }, [page, debouncedSearch, isAdmin]);

  const openCreate = () => {
    setEditingInsurer(null);
    setName("");
    setDialogOpen(true);
  };

  const openEdit = (insurer) => {
    setEditingInsurer(insurer);
    setName(insurer.name);
    setDialogOpen(true);
  };

  const saveInsurer = async (event) => {
    event.preventDefault();
    const normalizedName = name.trim();
    if (!normalizedName) {
      toast.error("Insurer name is required.");
      return;
    }

    setSaving(true);
    try {
      const response = editingInsurer
        ? await insurerService.updateInsurer(editingInsurer.id, {
            name: normalizedName,
          })
        : await insurerService.createInsurer({ name: normalizedName });
      if (response?.success === false) {
        throw new Error(response.message || "Could not save insurer.");
      }
      toast.success(editingInsurer ? "Insurer updated." : "Insurer created.");
      setDialogOpen(false);
      await loadInsurers();
    } catch (err) {
      toast.error(err?.message || "Could not save insurer.");
    } finally {
      setSaving(false);
    }
  };

  const setInsurerActive = async (insurer, isActive) => {
    const action = isActive ? "activate" : "deactivate";
    if (!isActive) {
      setConfirmDeactivate(insurer);
      return;
    }

    setBusyId(insurer.id);
    try {
      const response = isActive
        ? await insurerService.updateInsurer(insurer.id, { isActive: true })
        : await insurerService.deactivateInsurer(insurer.id);
      if (response?.success === false) {
        throw new Error(response.message || `Could not ${action} insurer.`);
      }
      toast.success(`Insurer ${isActive ? "activated" : "deactivated"}.`);
      await loadInsurers();
    } catch (err) {
      toast.error(err?.message || `Could not ${action} insurer.`);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 px-4 py-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-[#5c7481]">
            <button
              type="button"
              onClick={() => onNavigate("/admin/reports")}
              className="hover:text-[#183d50]"
            >
              Administration
            </button>
            <MaterialSymbol aria-hidden="true" className="text-xs">
              chevron_right</MaterialSymbol>
            <span className="font-bold text-[#183d50]">Insurers</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#183d50] lg:text-3xl">
            Insurers
          </h1>
          <p className="mt-1 text-xs text-[#5c7481]">
            Manage insurers available for Third Party policies.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadInsurers}
            disabled={loading}
            className="rounded-lg border border-[#d8e5ec] bg-white px-4 py-2.5 text-xs font-bold text-[#183d50] disabled:opacity-50"
          >
            Refresh
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#075778] px-4 py-2.5 text-xs font-bold text-white hover:opacity-90"
            >
              <MaterialSymbol aria-hidden="true" className="text-base">
                add</MaterialSymbol>
              Add Insurer
            </button>
          )}
        </div>
      </header>

      <section className="rounded-xl border border-[#e4edf2] bg-white p-4 shadow-xs">
        <label htmlFor="insurer-search" className="sr-only">
          Search insurers
        </label>
        <div className="relative max-w-lg">
          <MaterialSymbol
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-2 text-lg text-[#66808e]"
          >
            search</MaterialSymbol>
          <input
            id="insurer-search"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by insurer name..."
            className="w-full rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] py-2 pl-9 pr-9 text-xs text-[#183d50] placeholder:text-[#66808e] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#075778]"
          />
          {search && <button type="button" onClick={() => { setSearch(""); setPage(1); }} aria-label="Clear insurer search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#66808e] hover:bg-[#e4edf2] hover:text-[#183d50]"><MaterialSymbol aria-hidden="true" className="text-base">close</MaterialSymbol></button>}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#ffdad6] bg-[#fff4f2] p-4 text-sm text-[#93000a]"
        >
          {error}
        </div>
      )}

      <section
        aria-label="Insurer directory"
        className="overflow-hidden rounded-xl border border-[#e4edf2] bg-white shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-[#e4edf2] px-5 py-4">
          <h2 className="text-sm font-bold text-[#183d50]">Insurer directory</h2>
          {!loading && (
            <span className="text-xs text-[#5c7481]">{total} insurers</span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="h-10 border-b border-[#e4edf2] bg-[#f4f8fb]/70 text-[11px] font-bold uppercase tracking-wider text-[#5c7481]">
                <th scope="col" className="px-5 py-2">Insurer name</th>
                <th scope="col" className="px-5 py-2">Status</th>
                {isAdmin && <th scope="col" className="px-5 py-2 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4edf2] text-[#183d50]">
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 3 : 2} className="py-10 text-center text-[#66808e]">
                    Loading insurers...
                  </td>
                </tr>
              ) : insurers.length ? (
                insurers.map((insurer) => (
                  <tr key={insurer.id} className="h-14 hover:bg-[#f4f8fb]/50">
                    <td className="px-5 py-3 font-semibold">{insurer.name}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          insurer.isActive
                            ? "bg-[#e4f1f7] text-[#075778]"
                            : "bg-[#f1f3f4] text-[#5c7481]"
                        }`}
                      >
                        <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${insurer.isActive ? "bg-[#075778]" : "bg-[#66808e]"}`} />
                        {insurer.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    {isAdmin && <td className="px-5 py-3 text-right">
                      <div className="relative inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(insurer)}
                          aria-label={`Edit ${insurer.name}`}
                          title="Edit insurer"
                          className="rounded-md p-2 text-[#183d50] hover:bg-[#f4f8fb] focus-visible:outline-2 focus-visible:outline-[#075778]"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(openMenuId === insurer.id ? "" : insurer.id)}
                          aria-label={`More actions for ${insurer.name}`}
                          aria-expanded={openMenuId === insurer.id}
                          aria-haspopup="menu"
                          className="rounded-md p-2 text-[#5c7481] hover:bg-[#f4f8fb] focus-visible:outline-2 focus-visible:outline-[#075778]"
                        >
                          <MoreVertical size={18} aria-hidden="true" />
                        </button>
                        {openMenuId === insurer.id && <div role="menu" className="absolute right-0 top-full z-20 mt-1 min-w-40 rounded-lg border border-[#e4edf2] bg-white p-1 text-left shadow-lg">
                          <button type="button" role="menuitem" disabled={busyId === insurer.id} onClick={() => { setOpenMenuId(""); setInsurerActive(insurer, !insurer.isActive); }} className="flex w-full items-center gap-2 rounded px-3 py-2 text-xs font-medium text-[#183d50] hover:bg-[#f4f8fb] disabled:opacity-50">
                            <Power size={14} aria-hidden="true" />
                            {busyId === insurer.id ? "Saving..." : insurer.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </div>}
                      </div>
                    </td>}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={isAdmin ? 3 : 2} className="py-10 text-center text-[#66808e]">
                  No insurers found. Try another search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && <TablePagination
          page={page}
          totalPages={totalPages}
          total={total}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          loading={loading}
        />}
      </section>

      {confirmDeactivate && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busyId) setConfirmDeactivate(null); }}>
        <section role="alertdialog" aria-modal="true" aria-labelledby="deactivate-insurer-title" aria-describedby="deactivate-insurer-description" className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
          <h2 id="deactivate-insurer-title" className="text-lg font-bold text-[#183d50]">Deactivate insurer?</h2>
          <p id="deactivate-insurer-description" className="mt-2 text-sm text-[#5c7481]">{confirmDeactivate.name} will no longer be available for new policies. Existing policies will keep this insurer.</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" disabled={Boolean(busyId)} onClick={() => setConfirmDeactivate(null)} className="rounded-lg border border-[#d8e5ec] px-4 py-2 text-xs font-semibold text-[#183d50] disabled:opacity-50">Cancel</button>
            <button type="button" disabled={Boolean(busyId)} onClick={async () => { await setInsurerActive(confirmDeactivate, false); setConfirmDeactivate(null); }} className="rounded-lg bg-[#ba1a1a] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{busyId ? "Deactivating..." : "Deactivate"}</button>
          </div>
        </section>
      </div>}

      {canCreate && dialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setDialogOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="insurer-dialog-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="insurer-dialog-title" className="text-lg font-bold text-[#183d50]">
                  {editingInsurer ? "Edit insurer" : "Add insurer"}
                </h2>
                <p className="mt-1 text-xs text-[#5c7481]">
                  This name will be available in Third Party policy forms.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
                aria-label="Close insurer form"
                className="rounded p-1 text-[#5c7481] hover:bg-[#f4f8fb] disabled:opacity-50"
              >
                <MaterialSymbol aria-hidden="true" className="">close</MaterialSymbol>
              </button>
            </div>
            <form onSubmit={saveInsurer} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">
                Insurer name
                <input
                  autoFocus
                  required
                  maxLength={120}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. National Insurance"
                  className="rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 py-2 text-sm font-normal focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#075778]"
                />
              </label>
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDialogOpen(false)}
                  disabled={saving}
                  className="rounded-lg border border-[#d8e5ec] px-4 py-2 text-xs font-semibold text-[#183d50] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#075778] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingInsurer ? "Save changes" : "Create insurer"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};
