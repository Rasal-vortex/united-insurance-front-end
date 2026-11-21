export const TablePagination = ({ page, totalPages, total, pageSize = 10, onPageChange, loading = false }) => {
  const pages = Math.max(1, totalPages || 1);
  const start = total ? (page - 1) * pageSize + 1 : 0;
  const end = Math.min(page * pageSize, total || 0);

  return (
    <div className="flex flex-col gap-3 border-t border-[#e4edf2] px-5 py-3 text-xs text-[#5c7481] sm:flex-row sm:items-center sm:justify-between">
      <span>Showing {start}–{end} of {total || 0}</span>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1 || loading} className="rounded-md border border-[#d8e5ec] px-3 py-1.5 font-semibold text-[#183d50] disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
        <span aria-live="polite">Page {page} of {pages}</span>
        <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= pages || loading} className="rounded-md border border-[#d8e5ec] px-3 py-1.5 font-semibold text-[#183d50] disabled:cursor-not-allowed disabled:opacity-40">Next</button>
      </div>
    </div>
  );
};
