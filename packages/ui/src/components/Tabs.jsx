import React, { useState } from 'react';

export function Tabs({ tabs = [], defaultTab, onChange }) {
  const [active, setActive] = useState(defaultTab || tabs[0]?.id);

  const currentTab = tabs.find((t) => t.id === active) || tabs[0];

  const handleSelect = (id) => {
    setActive(id);
    onChange?.(id);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 mb-5" role="tablist">
        {tabs.map((tab) => {
          const selected = tab.id === currentTab?.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => handleSelect(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                selected
                  ? 'bg-[#071C42] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#071C42]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div>{currentTab?.content}</div>
    </div>
  );
}
