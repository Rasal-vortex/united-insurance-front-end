import { useCallback, useEffect, useState } from "react";
import { documentService } from "@/services/document-service";
import { customerService } from "@/services/customer-service";
import { policyService } from "@/services/policy-service";
import toast from "react-hot-toast";
import { TablePagination } from "@/components/ui/table-pagination";

const unwrapRows = (response) => { const data = response?.data ?? response; return Array.isArray(data) ? data : data?.records ?? data?.items ?? []; };
const PAGE_SIZE = 10;

export const DocumentsPage = ({ onNavigate, user }) => {
  const [documents, setDocuments] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [customers, setCustomers] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [requirements, setRequirements] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [downloadingId, setDownloadingId] = useState("");
  const [activeDocument, setActiveDocument] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [file, setFile] = useState(null);
  const [type, setType] = useState("RC");
  const [association, setAssociation] = useState("policy");
  const [associationId, setAssociationId] = useState("");

  const canManageDocuments = user?.userType === "BRANCH";

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const response = await documentService.getDocuments({ page, limit: PAGE_SIZE });
      setDocuments(unwrapRows(response));
      const rows = unwrapRows(response);
      setTotal(Number(response?.meta?.total ?? rows.length));
      setTotalPages(Number(response?.meta?.totalPages ?? Math.max(1, Math.ceil(rows.length / PAGE_SIZE))));
    } catch (error) {
      setErrorMessage(error.message || "Could not load documents.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadDocuments();
    Promise.all([
      customerService.getCustomers({ page: 1, limit: 100 }),
      policyService.getPolicies({ page: 1, limit: 100 }),
    ]).then(([customerResponse, policyResponse]) => {
      setCustomers(unwrapRows(customerResponse));
      setPolicies(unwrapRows(policyResponse));
    }).catch(() => {
      // Associations are only needed for the Branch upload form.
    });
  }, [loadDocuments]);

  const relatedRecords = association === "customer" ? customers : policies;

  useEffect(() => {
    if (association !== "policy" || !associationId) { setRequirements(null); return; }
    policyService.getDocumentRequirements(associationId).then((response) => setRequirements(response?.data ?? response)).catch((error) => setErrorMessage(error.message || "Could not load policy document checklist."));
  }, [association, associationId]);

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0] || null;
    if (!selected) {
      setFile(null);
      return;
    }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(selected.type)) {
      setErrorMessage("Choose a PDF, JPEG, or PNG file.");
      toast.error("Choose a PDF, JPEG, or PNG file.");
      event.target.value = "";
      setFile(null);
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setErrorMessage("The file must be 5 MB or smaller.");
      toast.error("The file must be 5 MB or smaller.");
      event.target.value = "";
      setFile(null);
      return;
    }
    setErrorMessage("");
    setFile(selected);
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    if (!file || !type.trim() || !associationId) {
      setErrorMessage("Choose a file, enter its type, and link it to a record.");
      toast.error("Choose a file, document type, and linked record.");
      return;
    }
    setUploading(true);
    setErrorMessage("");
    try {
      await documentService.uploadDocument({
        file,
        type: type.trim(),
        customerId: association === "customer" ? associationId : undefined,
        policyId: association === "policy" ? associationId : undefined,
      });
      setUploadOpen(false);
      setFile(null);
      setType("RC");
      setAssociationId("");
      await loadDocuments();
    } catch (error) {
      setErrorMessage(error.message || "Document upload failed.");
      toast.error(error.message || "Document upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (document) => {
    setDownloadingId(document.id);
    setErrorMessage("");
    try {
      const content = await documentService.getDocumentContent(document.id);
      const objectUrl = URL.createObjectURL(content);
      const link = window.document.createElement("a");
      link.href = objectUrl;
      link.download = document.fileName || "document";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (error) {
      setErrorMessage(error.message || "Could not download this document.");
    } finally {
      setDownloadingId("");
    }
  };

  const handleViewDetails = async (document) => {
    setActiveDocument({ ...document, loading: true });
    setDetailLoading(true);
    try {
      const response = await documentService.getDocumentById(document.id);
      setActiveDocument(response?.data ?? response);
    } catch (error) {
      setActiveDocument({ ...document, error: error.message || "Could not load document details." });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDelete = async (documentId) => {
    if (!window.confirm("Delete this document?")) return;
    setDeletingId(documentId);
    setErrorMessage("");
    try {
      await documentService.deleteDocument(documentId);
      setDocuments((current) => current.filter((document) => document.id !== documentId));
      setTotal((current) => Math.max(0, current - 1));
      if (documents.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadDocuments();
    } catch (error) {
      setErrorMessage(error.message || "Document could not be deleted.");
    } finally {
      setDeletingId("");
    }
  };

  const recordLabel = (record) => {
    if (association === "customer") return record.name || "Customer";
    if (association === "policy") return record.policyNumber || "Policy";
    return "Policy";
  };

  return (
    <div className="px-4 py-5 lg:px-8 flex flex-col gap-4 w-full max-w-[1500px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1 text-[#5c7481] text-[11px] uppercase tracking-wider font-semibold">
            <button type="button" className="hover:text-[#183d50]" onClick={() => onNavigate("/branch/policies")}>Home</button>
            <span className="material-symbols-outlined text-[13px]">chevron_right</span>
            <span className="text-[#183d50] font-bold">Documents</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <h1 className="text-2xl font-bold text-[#183d50] tracking-tight">Documents</h1>
            <span className="bg-[#e4f1f7] text-[#164156] text-xs px-2.5 py-0.5 rounded-full font-bold">{total}</span>
          </div>
          <p className="text-xs text-[#5c7481]">Policy and customer files, with required document tracking by insurance class.</p>
        </div>
        {canManageDocuments && (
          <button type="button" onClick={() => { setErrorMessage(""); setUploadOpen(true); }} className="flex items-center gap-1.5 px-3.5 py-2 bg-[#075778] text-[#ffffff] hover:opacity-95 text-xs font-bold rounded-lg shadow-sm">
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            <span>Upload Document</span>
          </button>
        )}
      </div>

      {errorMessage && <div role="alert" className="p-3 rounded-lg bg-[#ffdad6] text-[#93000a] text-sm">{errorMessage}</div>}

      <div className="bg-white rounded-xl border border-[#e4edf2] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f4f8fb]/70 text-[#5c7481] text-[11px] font-bold uppercase tracking-wider h-10 border-b border-[#e4edf2]">
                <th className="px-5 py-2">File name</th>
                <th className="px-5 py-2">File type</th>
                <th className="px-5 py-2">Linked records</th>
                <th className="px-5 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4edf2]">
              {loading ? (
                <tr><td colSpan={4} className="py-12 text-center text-[#66808e]">Loading documents...</td></tr>
              ) : documents.length === 0 ? (
                <tr><td colSpan={4} className="py-12 text-center text-[#66808e]">No documents returned.</td></tr>
              ) : documents.map((document) => (
                <tr key={document.id} className="hover:bg-[#f4f8fb]/50 transition-colors h-14">
                  <td className="px-5 py-3 font-bold text-[#183d50] text-[13px]">{document.fileName || "—"}</td>
                  <td className="px-5 py-3 text-[#5c7481]">{document.type || "—"}</td>
                  <td className="px-5 py-3 text-[#5c7481]">
                  {[document.customerId && "Customer", document.policyId && "Policy"].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button type="button" onClick={() => handleDownload(document)} disabled={downloadingId === document.id} className="px-2.5 py-1 rounded bg-[#f4f8fb] border border-[#d8e5ec] hover:bg-[#e4f1f7] text-[11px] font-bold text-[#183d50] disabled:opacity-50">
                        {downloadingId === document.id ? "Downloading..." : "Download"}
                      </button>
                      <button type="button" onClick={() => handleViewDetails(document)} className="px-2.5 py-1 rounded bg-white border border-[#d8e5ec] hover:bg-[#f4f8fb] text-[11px] font-bold text-[#183d50]">Details</button>
                      {canManageDocuments && (
                        <button type="button" onClick={() => handleDelete(document.id)} disabled={deletingId === document.id} className="p-1 rounded text-[#ba1a1a] hover:bg-[#ffdad6] disabled:opacity-50" title="Delete document" aria-label="Delete document">
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TablePagination page={page} totalPages={totalPages} total={total} pageSize={PAGE_SIZE} onPageChange={setPage} loading={loading} />
      </div>

      {activeDocument && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/60 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="document-details-title" className="w-full max-w-lg rounded-xl border border-[#e4edf2] bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="document-details-title" className="text-lg font-bold text-[#183d50]">Document details</h2>
              <button type="button" onClick={() => setActiveDocument(null)} className="rounded px-2 py-1 text-sm">Close</button>
            </div>
            {detailLoading || activeDocument.loading ? (
              <p className="py-6 text-center text-sm text-[#66808e]">Loading document details...</p>
            ) : activeDocument.error ? (
              <p role="alert" className="py-4 text-sm text-[#ba1a1a]">{activeDocument.error}</p>
            ) : (
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ["File name", activeDocument.fileName],
                  ["Document type", activeDocument.type],
                  ["Linked to", [activeDocument.customerId && "Customer", activeDocument.policyId && "Policy"].filter(Boolean).join(", ") || null],
                ].filter(([, value]) => value != null).map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-[#66808e]">{label}</dt>
                    <dd className="mt-1 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        </div>
      )}

      {uploadOpen && canManageDocuments && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#183d50]/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full shadow-2xl border border-[#e4edf2]">
            <div className="flex items-center justify-between pb-3 border-b border-[#e4edf2]">
              <h2 className="text-base font-bold text-[#183d50]">Upload document</h2>
              <button type="button" onClick={() => setUploadOpen(false)} aria-label="Close upload form"><span className="material-symbols-outlined">close</span></button>
            </div>
            <form onSubmit={handleUpload} className="flex flex-col gap-3 mt-4">
              {errorMessage && <div role="alert" className="p-3 rounded-lg bg-[#ffdad6] text-[#93000a] text-xs">{errorMessage}</div>}
              <label className="text-xs font-semibold">File (PDF, JPEG, or PNG; max 5 MB)
                <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handleFileChange} required className="block w-full mt-1 p-2 border border-[#d8e5ec] rounded-lg text-xs bg-[#f4f8fb]" />
              </label>
              <label className="text-xs font-semibold">Document type
                <select value={type} onChange={(event) => setType(event.target.value)} required className="block w-full mt-1 h-9 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-xs"><option value="RC">Registration certificate (RC)</option><option value="INSURANCE_COPY">Insurance copy</option><option value="OTHER">Other</option></select>
              </label>
              <label className="text-xs font-semibold">Link to
                <select value={association} onChange={(event) => { setAssociation(event.target.value); setAssociationId(""); }} className="block w-full mt-1 h-9 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-xs">
                  <option value="policy">Policy</option>
                  <option value="customer">Customer</option>
                </select>
              </label>
              {association === "policy" && associationId && requirements && <section className="rounded-lg border border-[#d8e5ec] bg-[#fbfafc] p-3" aria-label="Policy document checklist"><h3 className="text-xs font-bold text-[#183d50]">Required documents</h3><ul className="mt-2 space-y-1 text-xs">{(requirements.requirements || requirements.documents || []).map((item) => <li key={item.type} className="flex justify-between gap-3"><span>{item.type?.replaceAll("_", " ")}</span><span className={item.uploaded ? "text-[#245b32]" : "text-[#93000a]"}>{item.uploaded ? "Uploaded" : "Missing"}</span></li>)}</ul></section>}
              <label className="text-xs font-semibold">Record
                <select value={associationId} onChange={(event) => setAssociationId(event.target.value)} required className="block w-full mt-1 h-9 px-3 bg-[#f4f8fb] border border-[#d8e5ec] rounded-lg text-xs">
                  <option value="">Select a record</option>
                  {relatedRecords.map((record) => <option key={record.id} value={record.id}>{recordLabel(record)}</option>)}
                </select>
              </label>
              <div className="mt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setUploadOpen(false)} className="px-3 py-1.5 rounded-lg bg-[#f4f8fb] text-xs font-semibold">Cancel</button>
                <button type="submit" disabled={uploading} className="px-4 py-1.5 rounded-lg bg-[#075778] text-[#ffffff] text-xs font-bold disabled:opacity-50">{uploading ? "Uploading..." : "Upload"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
