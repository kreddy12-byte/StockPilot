import Button from "./Button.jsx";

export default function Pagination({ page, totalPages, summary, onPage }) {
  const current = Number(page) || 1;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-600">{summary}</p>
      {totalPages > 1 ? (
        <div className="flex items-center gap-2">
          <Button variant="secondary" disabled={current <= 1} onClick={() => onPage(String(current - 1))}>
            Previous
          </Button>
          <span className="text-sm text-slate-600">
            Page {current} of {totalPages}
          </span>
          <Button variant="secondary" disabled={current >= totalPages} onClick={() => onPage(String(current + 1))}>
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
}
