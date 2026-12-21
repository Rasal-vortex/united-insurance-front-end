import { useEffect, useState } from "react";
import { MaterialSymbol } from "@/components/ui/material-icons";
import { TablePagination } from "@/components/ui/table-pagination";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { bijuWorkService } from "@/services/biju-work-service";
import { formatCurrency, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";
import { useEscapeClose } from "@/hooks/use-escape-close";

const PAGE_SIZE = 10;
const WORK_TYPES = [
  ["HP_CANCELLATION", "HP Cancellation"],
  ["RC_TRANSFER", "RC Transfer"],
  ["DRIVING_LICENSE_RENEWAL", "Driving License Renewal"],
  ["FITNESS", "Fitness"],
];
const STATUSES = [["PENDING", "Pending"], ["IN_PROGRESS", "In progress"], ["COMPLETED", "Completed"], ["CANCELLED", "Cancelled"]];
const EMPTY_FORM = { vehicleNumber: "", clientPhoneNumber: "", workType: "", fundsReceived: "0", status: "PENDING" };

const statusStyle = (status) => {
  if (status === "COMPLETED") return "bg-[#e8f5e9] text-[#2e7d32]";
  if (status === "CANCELLED") return "bg-[#ffebee] text-[#b3261e]";
  if (status === "IN_PROGRESS") return "bg-[#fff4df] text-[#855900]";
  return "bg-[#e4f1f7] text-[#075778]";
};

export const BijuWorksPage = () => {
  const [works, setWorks] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWork, setEditingWork] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  useEscapeClose(() => setDialogOpen(false), {
    open: dialogOpen,
    canClose: !saving,
  });

  const loadWorks = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await bijuWorkService.getWorks({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch.trim(),
        status: statusFilter,
      });
      if (!Array.isArray(response?.data)) throw new Error("The Biju Works response did not contain a data array.");
      setWorks(response.data);
      setTotal(Number(response?.meta?.total ?? response.data.length));
      setTotalPages(Number(response?.meta?.totalPages ?? Math.max(1, Math.ceil(response.data.length / PAGE_SIZE))));
    } catch (err) {
      setError(err?.message || "Could not load Biju Works.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadWorks(); }, [page, debouncedSearch, statusFilter]);

  const openCreate = () => {
    setEditingWork(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setDialogOpen(true);
  };

  const openEdit = (work) => {
    setEditingWork(work);
    setForm({
      vehicleNumber: work.vehicleNumber,
      clientPhoneNumber: work.clientPhoneNumber,
      workType: work.workType,
      fundsReceived: String(work.fundsReceived),
      status: work.status,
    });
    setFieldErrors({});
    setDialogOpen(true);
  };

  const submit = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!form.vehicleNumber.trim()) errors.vehicleNumber = "This field is required.";
    if (!form.clientPhoneNumber.trim()) errors.clientPhoneNumber = "This field is required.";
    if (!form.workType) errors.workType = "This field is required.";
    if (form.fundsReceived === "") errors.fundsReceived = "This field is required.";
    else if (!Number.isFinite(Number(form.fundsReceived)) || Number(form.fundsReceived) < 0) errors.fundsReceived = "Enter an amount of ₹0 or more.";
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        vehicleNumber: form.vehicleNumber.trim(),
        clientPhoneNumber: form.clientPhoneNumber.trim(),
        workType: form.workType,
        fundsReceived: Number(form.fundsReceived),
        status: form.status,
      };
      const response = editingWork
        ? await bijuWorkService.updateWork(editingWork.id, payload)
        : await bijuWorkService.createWork(payload);
      if (response?.success === false) throw new Error(response.message || "Could not save work item.");
      toast.success(editingWork ? "Work item updated." : "Work item added.");
      setDialogOpen(false);
      await loadWorks();
    } catch (err) {
      toast.error(err?.message || "Could not save work item.");
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  };

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 px-1 py-1 lg:px-3 lg:py-3">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-[#183d50]">Biju Works</h1>
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 rounded-lg bg-[#075778] px-4 py-2.5 text-xs font-bold text-white hover:opacity-90">
          <MaterialSymbol aria-hidden="true" className="text-base">add</MaterialSymbol> Add Work
        </button>
      </header>

      <section className="overflow-hidden rounded-xl border border-[#e4edf2] bg-white shadow-xs">
        <div className="grid grid-cols-1 gap-3 border-b border-[#e4edf2] p-4 sm:grid-cols-[minmax(0,1fr)_220px]">
          <label className="relative block">
            <span className="sr-only">Search Biju Works</span>
            <MaterialSymbol aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#66808e]">search</MaterialSymbol>
            <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search vehicle or client phone..." className="h-10 w-full rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] pl-9 pr-3 text-xs text-[#183d50] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#075778]" />
          </label>
          <select aria-label="Filter by work status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-xs text-[#183d50]">
            <option value="">All statuses</option>
            {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead><tr className="h-10 border-b border-[#e4edf2] bg-[#f4f8fb]/70 text-[11px] font-bold uppercase tracking-wider text-[#5c7481]"><th className="px-4 py-2">Vehicle Number</th><th className="px-4 py-2">Client Phone Number</th><th className="px-4 py-2">Work Type</th><th className="px-4 py-2">Funds Received</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Created</th><th className="px-4 py-2 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-[#e4edf2] text-[#183d50]">
              {loading ? <tr><td colSpan={7} className="py-10 text-center text-[#66808e]">Loading work items...</td></tr> : error ? <tr><td colSpan={7} className="py-10 text-center text-[#ba1a1a]">{error}</td></tr> : works.length ? works.map((work) => <tr key={work.id} className="hover:bg-[#f4f8fb]/50"><td className="px-4 py-1.5 font-mono font-semibold">{work.vehicleNumber}</td><td className="px-4 py-1.5">{work.clientPhoneNumber}</td><td className="px-4 py-1.5">{WORK_TYPES.find(([value]) => value === work.workType)?.[1] || work.workType}</td><td className="px-4 py-1.5 font-mono">{formatCurrency(Number(work.fundsReceived))}</td><td className="px-4 py-1.5"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyle(work.status)}`}>{STATUSES.find(([value]) => value === work.status)?.[1] || work.status}</span></td><td className="px-4 py-1.5">{formatDate(work.createdAt)}</td><td className="px-4 py-1.5 text-right"><button type="button" onClick={() => openEdit(work)} className="rounded-md border border-[#d8e5ec] px-2.5 py-1.5 text-xs font-semibold hover:bg-[#f4f8fb]">Edit</button></td></tr>) : <tr><td colSpan={7} className="py-10 text-center text-[#66808e]">No Biju Works found. Add a work item to get started.</td></tr>}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && <TablePagination page={page} totalPages={totalPages} total={total} pageSize={PAGE_SIZE} onPageChange={setPage} loading={loading} />}
      </section>

      {dialogOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/50 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialogOpen(false); }}>
        <form onSubmit={submit} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-2xl sm:p-6">
          <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold text-[#183d50]">{editingWork ? "Update work" : "Add work"}</h2><button type="button" onClick={() => setDialogOpen(false)} aria-label="Close" className="rounded p-1 text-[#66808e] hover:bg-[#f4f8fb]"><MaterialSymbol>close</MaterialSymbol></button></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Vehicle Number<input required value={form.vehicleNumber} onChange={updateField("vehicleNumber")} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm font-normal" />{fieldErrors.vehicleNumber && <span role="alert" className="text-[11px] text-[#ba1a1a]">{fieldErrors.vehicleNumber}</span>}</label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Client Phone Number<input required type="tel" value={form.clientPhoneNumber} onChange={updateField("clientPhoneNumber")} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm font-normal" />{fieldErrors.clientPhoneNumber && <span role="alert" className="text-[11px] text-[#ba1a1a]">{fieldErrors.clientPhoneNumber}</span>}</label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Work Type<select required value={form.workType} onChange={updateField("workType")} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm font-normal"><option value="">Select work type</option>{WORK_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>{fieldErrors.workType && <span role="alert" className="text-[11px] text-[#ba1a1a]">{fieldErrors.workType}</span>}</label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Funds Received (₹)<input required type="number" min="0" step="0.01" value={form.fundsReceived} onChange={updateField("fundsReceived")} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm font-normal" />{fieldErrors.fundsReceived && <span role="alert" className="text-[11px] text-[#ba1a1a]">{fieldErrors.fundsReceived}</span>}</label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Status<select value={form.status} onChange={updateField("status")} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm font-normal">{STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          </div>
          <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setDialogOpen(false)} disabled={saving} className="rounded-lg border border-[#d8e5ec] px-4 py-2 text-xs font-semibold text-[#183d50]">Cancel</button><button type="submit" disabled={saving} className="rounded-lg bg-[#075778] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{saving ? "Saving..." : editingWork ? "Save changes" : "Add work"}</button></div>
        </form>
      </div>}
    </div>
  );
};
