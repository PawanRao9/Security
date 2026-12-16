import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export function Drawer({ open, onClose, title, side = 'right', children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const sideClass = side === 'left' ? 'left-0' : 'right-0';

  return (
    <div className="fixed inset-0 z-50 flex bg-[#071C42]/60 backdrop-blur-xs" onClick={onClose}>
      <aside
        className={`fixed top-0 bottom-0 ${sideClass} w-80 max-w-[88vw] bg-white shadow-2xl flex flex-col z-50`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-[#071C42] text-white">
          <span className="font-bold text-base">{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}
