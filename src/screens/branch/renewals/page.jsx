import { useCallback, useEffect, useState } from "react";
import { renewalService } from "@/services/renewal-service";
import { insurerService } from "@/services/insurer-service";
import { formatCurrency, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";

const cards = [
  { id: "DUE_30", label: "Due in 30 days", count: "due30", tone: "blue" },
  { id: "DUE_7", label: "Due in 7 days", count: "due7", tone: "amber" },
  { id: "EXPIRED", label: "Expired, not renewed", count: "expired", tone: "red" },
  { id: "RENEWED_MONTH", label: "Renewed this month", count: "renewedMonth", tone: "green" },
];
const workflowStatuses = [
  ["NOT_CONTACTED", "Not contacted"], ["CONTACTED", "Contacted"],
  ["WAITING_FOR_CUSTOMER", "Waiting for customer"], ["DOCUMENTS_NEEDED", "Documents needed"],
  ["IN_PROGRESS", "Renewal in progress"], ["LOST", "Lost"],
];
const daysRemaining = (value) => {
  if (!value) return null;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(value);
  return Math.ceil((Date.UTC(due.getFullYear(), due.getMonth(), due.getDate()) - today) / 86400000);
};
const getOneYearFromToday = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const statusLabel = (value) => workflowStatuses.find(([key]) => key === value)?.[1] || "Not contacted";

export const RenewalsPage = () => {
  const [bucket, setBucket] = useState("DUE_30");
  const [renewals, setRenewals] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [completing, setCompleting] = useState(null);
  const [renewalForm, setRenewalForm] = useState({ policyNumber: "", insurerType: "UNITED", insurerId: "", premium: "", expiryDate: getOneYearFromToday(), insuranceClass: "FIRST_CLASS", vehicleType: "FOUR_WHEELER", initialPayment: "0" });
  const [insurers, setInsurers] = useState([]);
  const [noteDrafts, setNoteDrafts] = useState({});
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  const fetchRenewals = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await renewalService.getRenewals({ page, limit, bucket });
      if (!Array.isArray(response?.data)) throw new Error("Could not load renewal records.");
      setRenewals(response.data);
      setCounts(response.counts || {});
      setTotal(Number(response.meta?.total ?? response.data.length));
      setTotalPages(Number(response.meta?.totalPages ?? 1));
    } catch (err) {
      setError(err?.message || "Could not load renewals.");
      setRenewals([]);
    } finally { setLoading(false); }
  }, [page, bucket]);

  useEffect(() => { fetchRenewals(); }, [fetchRenewals]);
  useEffect(() => {
    if (!completing || renewalForm.insurerType !== "THIRD_PARTY") return;
    insurerService.getInsurers({ page: 1, limit: 100, isActive: true })
      .then((response) => setInsurers(Array.isArray(response?.data) ? response.data : []))
      .catch((err) => toast.error(err?.message || "Could not load insurers."));
  }, [completing, renewalForm.insurerType]);

  const updateStatus = async (renewal, workflowStatus) => {
    setSavingId(renewal.id);
    try {
      await renewalService.updateRenewal(renewal.id, { workflowStatus });
      toast.success("Renewal status updated.");
      await fetchRenewals();
    } catch (err) { toast.error(err?.message || "Could not update renewal status."); }
    finally { setSavingId(null); }
  };
  const saveNote = async (renewal) => {
    setSavingId(renewal.id);
    try {
      await renewalService.updateRenewal(renewal.id, { notes: noteDrafts[renewal.id] ?? renewal.notes ?? "" });
      toast.success("Renewal note saved.");
      await fetchRenewals();
    } catch (err) { toast.error(err?.message || "Could not save renewal note."); }
    finally { setSavingId(null); }
  };

  const completeRenewal = async (event) => {
    event.preventDefault();
    if (!completing) return;
    setSavingId(completing.id);
    try {
      await renewalService.completeRenewal(completing.id, {
        ...renewalForm,
        expiryDate: new Date(`${renewalForm.expiryDate}T12:00:00`).toISOString(),
        premium: Number(renewalForm.premium),
        initialPayment: Number(renewalForm.initialPayment || 0),
        insurerId: renewalForm.insurerType === "THIRD_PARTY" ? renewalForm.insurerId : null,
      });
      toast.success("Renewal completed and new policy created.");
      setCompleting(null);
      await fetchRenewals();
    } catch (err) { toast.error(err?.message || "Could not complete renewal."); }
    finally { setSavingId(null); }
  };

  return <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-1 py-1 lg:px-3 lg:py-3">
    <header><h1 className="text-2xl font-bold tracking-tight text-[#183d50]">Renewals</h1><p className="mt-1 text-xs text-[#5c7481]">Track policies due for renewal and update their contact status.</p></header>
    <section aria-label="Renewal summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const selected = bucket === card.id;
        return <button key={card.id} type="button" aria-pressed={selected} onClick={() => { setBucket(card.id); setPage(1); }} className={`rounded-xl border bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#075778] ${selected ? "border-[#075778] ring-1 ring-[#075778]" : "border-[#e4edf2]"}`}>
          <span className="text-xs font-semibold text-[#5c7481]">{card.label}</span><span className={`mt-2 block text-2xl font-bold ${card.tone === "red" ? "text-[#a13e3a]" : card.tone === "green" ? "text-[#27724e]" : card.tone === "amber" ? "text-[#95630b]" : "text-[#075778]"}`}>{counts[card.count] ?? "—"}</span>
        </button>;
      })}
    </section>
    {error && <div role="alert" className="rounded-lg border border-[#ffdad6] bg-[#fff4f2] p-4 text-sm text-[#93000a]">{error}<button type="button" onClick={fetchRenewals} className="ml-3 font-semibold underline">Try again</button></div>}
    <section className="overflow-x-auto rounded-xl border border-[#e4edf2] bg-white shadow-xs">
      <table className="w-full min-w-[760px] text-left text-xs">
        <thead><tr className="h-11 border-b border-[#e4edf2] bg-[#f4f8fb]/70 text-[11px] font-bold uppercase tracking-wider text-[#5c7481]"><th className="px-5">Customer name</th><th className="px-5">Phone</th><th className="px-5">Expiry date and days remaining</th><th className="px-5">Premium</th><th className="px-5">Renewal status</th></tr></thead>
        <tbody className="divide-y divide-[#e4edf2]">
          {loading ? <tr><td colSpan={5} className="py-12 text-center text-[#66808e]">Loading renewals…</td></tr> : renewals.length === 0 ? <tr><td colSpan={5} className="py-12 text-center text-[#66808e]">No policies in this renewal view.</td></tr> : renewals.map((renewal) => {
            const days = daysRemaining(renewal.dueDate);
            return <tr key={renewal.id} className="h-14 hover:bg-[#f4f8fb]/50"><td className="px-5 font-semibold text-[#183d50]">{renewal.policy?.customer?.name || "—"}</td><td className="px-5 text-[#5c7481]">{renewal.policy?.customer?.phone || "—"}</td><td className="px-5 text-[#5c7481]"><span>{renewal.dueDate ? formatDate(renewal.dueDate) : "—"}</span><span className={`ml-2 font-semibold ${days < 0 ? "text-[#a13e3a]" : days <= 7 ? "text-[#95630b]" : "text-[#5c7481]"}`}>{days == null ? "" : days < 0 ? `${Math.abs(days)} days overdue` : days === 0 ? "Due today" : `${days} days left`}</span></td><td className="px-5 text-[#5c7481]">{renewal.policy?.premium != null ? formatCurrency(Number(renewal.policy.premium)) : "—"}</td><td className="px-5"><div className="flex flex-wrap items-center gap-2"><select aria-label={`Renewal status for ${renewal.policy?.customer?.name || "customer"}`} disabled={savingId === renewal.id} value={renewal.workflowStatus || "NOT_CONTACTED"} onChange={(event) => updateStatus(renewal, event.target.value)} className="max-w-full rounded-md border border-[#d8e5ec] bg-white px-2.5 py-2 text-xs font-medium text-[#183d50] focus-visible:outline-2 focus-visible:outline-[#075778]">{workflowStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><details className="relative"><summary className="cursor-pointer list-none rounded border border-[#d8e5ec] px-2 py-1.5 text-[11px] font-semibold text-[#365668]">Note</summary><div className="absolute right-0 z-10 mt-1 w-64 rounded-lg border border-[#d8e5ec] bg-white p-3 shadow-lg"><label className="text-xs font-semibold text-[#365668]">Contact note<textarea rows={3} value={noteDrafts[renewal.id] ?? renewal.notes ?? ""} onChange={(event) => setNoteDrafts((drafts) => ({ ...drafts, [renewal.id]: event.target.value }))} className="mt-1 block w-full rounded border border-[#d8e5ec] p-2 text-xs font-normal" /></label><button type="button" disabled={savingId === renewal.id} onClick={() => saveNote(renewal)} className="mt-2 rounded bg-[#075778] px-3 py-1.5 text-xs font-semibold text-white">Save note</button></div></details>{renewal.workflowStatus !== "RENEWED" && <button type="button" onClick={() => { setRenewalForm({ policyNumber: "", insurerType: renewal.policy?.insurerType || "UNITED", insurerId: renewal.policy?.insurerId || "", premium: String(renewal.policy?.premium || ""), expiryDate: getOneYearFromToday(), insuranceClass: renewal.policy?.insuranceClass || "FIRST_CLASS", vehicleType: renewal.policy?.vehicleType || "FOUR_WHEELER", initialPayment: "0" }); setCompleting(renewal); }} className="rounded border border-[#075778] px-2.5 py-1.5 font-semibold text-[#075778] hover:bg-[#e4f1f7]">Complete</button>}</div></td></tr>;
          })}
        </tbody>
      </table>
      <div className="flex items-center justify-between border-t border-[#e4edf2] bg-[#f4f8fb]/70 px-5 py-3 text-xs text-[#5c7481]"><span>Showing {renewals.length} of {total} renewals</span>{totalPages > 1 && <div className="flex items-center gap-2"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded border border-[#d8e5ec] bg-white px-3 py-1 disabled:opacity-40">Previous</button><span>Page {page} of {totalPages}</span><button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="rounded border border-[#d8e5ec] bg-white px-3 py-1 disabled:opacity-40">Next</button></div>}</div>
    </section>
    {completing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#e4edf2] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#d8e5ec] bg-[#f4f8fb] px-6 py-4">
          <div><h2 className="text-[17px] font-bold leading-tight text-[#183d50]">Create Insurance Policy</h2><p className="mt-1 text-xs text-[#66808e]">Create a renewed policy for {completing.policy?.customer?.name}.</p></div>
          <button type="button" onClick={() => setCompleting(null)} aria-label="Close" className="rounded-lg px-2 py-1 text-lg text-[#66808e] hover:bg-[#e4f1f7]">×</button>
        </div>
        <form id="renewal-completion-form" onSubmit={completeRenewal} className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50] sm:col-span-2">Policy Number <span className="sr-only">required</span><input required value={renewalForm.policyNumber} onChange={(event) => setRenewalForm((form) => ({ ...form, policyNumber: event.target.value }))} placeholder="e.g. POL-9021" className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm font-mono uppercase focus:border-[#075778] focus:bg-white focus:outline-none" /></label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Annual Premium (₹)<input required type="number" min="0" step="0.01" value={renewalForm.premium} onChange={(event) => setRenewalForm((form) => ({ ...form, premium: event.target.value }))} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm font-mono focus:border-[#075778] focus:bg-white focus:outline-none" /></label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Amount received (₹)<input required type="number" min="0" max={renewalForm.premium || undefined} step="0.01" value={renewalForm.initialPayment} onChange={(event) => setRenewalForm((form) => ({ ...form, initialPayment: event.target.value }))} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm font-mono focus:border-[#075778] focus:bg-white focus:outline-none" /></label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Expiration Date<input required type="date" value={renewalForm.expiryDate} onChange={(event) => setRenewalForm((form) => ({ ...form, expiryDate: event.target.value }))} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm focus:border-[#075778] focus:bg-white focus:outline-none" /></label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Insurance class<select value={renewalForm.insuranceClass} onChange={(event) => setRenewalForm((form) => ({ ...form, insuranceClass: event.target.value }))} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm"><option value="FIRST_CLASS">First Class</option><option value="THIRD_PARTY">Third Party</option></select></label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Insurance Type<select value={renewalForm.insurerType} onChange={(event) => setRenewalForm((form) => ({ ...form, insurerType: event.target.value, insurerId: "" }))} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm"><option value="UNITED">United</option><option value="THIRD_PARTY">Other</option></select></label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#183d50]">Insurer{renewalForm.insurerType === "UNITED" ? <select disabled value="UNITED" className="h-10 rounded-lg border border-[#d8e5ec] bg-[#eaf3f7] px-3 text-sm font-medium text-[#183d50]"><option value="UNITED">United Insurance</option></select> : <select required value={renewalForm.insurerId} onChange={(event) => setRenewalForm((form) => ({ ...form, insurerId: event.target.value }))} className="h-10 rounded-lg border border-[#d8e5ec] bg-[#f4f8fb] px-3 text-sm"><option value="">{insurers.length ? "Select an insurer" : "No active insurers available"}</option>{insurers.map((insurer) => <option key={insurer.id} value={insurer.id}>{insurer.name}</option>)}</select>}</label>
          </div>
        </form>
        <div className="flex items-center justify-between border-t border-[#d8e5ec] bg-[#f4f8fb] px-6 py-4"><button type="button" onClick={() => setCompleting(null)} className="rounded-lg border border-[#d8e5ec] bg-white px-4 py-2 text-xs font-semibold text-[#183d50] hover:bg-[#e4edf2]">Cancel</button><button type="submit" form="renewal-completion-form" disabled={savingId === completing.id} className="rounded-lg bg-[#075778] px-5 py-2.5 text-xs font-bold text-white shadow-md hover:opacity-95 disabled:opacity-50">{savingId === completing.id ? "Saving…" : "Create policy"}</button></div>
      </div>
    </div>}
  </div>;
};
