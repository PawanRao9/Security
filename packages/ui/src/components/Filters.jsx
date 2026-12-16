import React from 'react';

export function Filters({ options = [], activeValue, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {options.map((option) => {
        const active = option.value === activeValue;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange?.(option.value)}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer ${
              active
                ? 'bg-[#071C42] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-[#123D78] hover:text-[#071C42]'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
