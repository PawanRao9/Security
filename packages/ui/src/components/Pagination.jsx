import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({ page = 1, totalPages = 1, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <div className="flex items-center justify-center gap-1.5 mt-6" role="navigation" aria-label="Pagination">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange?.(page - 1)}
        className="p-2 rounded-lg border border-slate-200 text-[#071C42] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange?.(p)}
          className={`min-w-9 h-9 px-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            p === page ? 'bg-[#071C42] text-white' : 'border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange?.(page + 1)}
        className="p-2 rounded-lg border border-slate-200 text-[#071C42] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
