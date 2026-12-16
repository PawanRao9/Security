import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function Dropdown({ trigger, items = [], align = 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 cursor-pointer"
        aria-expanded={open}
      >
        {trigger}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className={`absolute mt-2 w-52 rounded-xl bg-white shadow-xl border border-slate-200 py-1.5 z-40 ${
            align === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          {items.map((item) => (
            <button
              key={item.key || item.label}
              type="button"
              onClick={() => {
                setOpen(false);
                item.onClick?.();
              }}
              className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between hover:bg-[#F7FAFF] cursor-pointer ${
                item.active ? 'font-semibold text-[#123D78] bg-[#F7FAFF]' : 'text-slate-700'
              }`}
            >
              <span>{item.label}</span>
              {item.badge && <span className="text-xs text-[#19A7A0]">{item.badge}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
