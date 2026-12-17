import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function PaginationBar({ page, totalPages, onPageChange }) {
  const pageNumbers = useMemo(
    () =>
      Array.from({ length: totalPages }, (_, i) => i + 1)
        .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
        .reduce((acc, p, idx, arr) => {
          if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...');
          acc.push(p);
          return acc;
        }, []),
    [totalPages, page]
  );

  if (totalPages <= 1) return null;

  return (
    <div className="pagination-bar">
      <button
        type="button"
        className="page-btn"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
      >
        <ChevronLeft size={16} /> Prev
      </button>

      <div className="page-numbers">
        {pageNumbers.map((item, idx) =>
          item === '...' ? (
            <span key={`dots-${idx}`} className="page-dots">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={item === page ? 'page-num active' : 'page-num'}
              onClick={() => onPageChange(item)}
            >
              {item}
            </button>
          )
        )}
      </div>

      <button
        type="button"
        className="page-btn"
        disabled={page >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
      >
        Next <ChevronRight size={16} />
      </button>
    </div>
  );
}
