import React from 'react';
import { ShieldAlert } from 'lucide-react';

export function EmptyState({ icon, title = 'Nothing here yet', description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-10 text-center max-w-xl mx-auto">
      <div className="mx-auto mb-3 h-12 w-12 rounded-xl bg-[#071C42]/5 text-[#123D78] flex items-center justify-center">
        {icon || <ShieldAlert className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-bold text-[#071C42]">{title}</h3>
      {description && <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
