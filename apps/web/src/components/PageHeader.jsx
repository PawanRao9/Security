import React from 'react';
import { Breadcrumbs } from '@safetrue/ui';

export function PageHeader({ eyebrow, title, subtitle, breadcrumbs = [] }) {
  return (
    <section className="relative bg-gradient-to-br from-[#071C42] via-[#0B275A] to-[#123D78] text-white py-14 md:py-18 overflow-hidden border-b border-[#19A7A0]/25">
      <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(circle_at_top_right,#19A7A0,transparent_50%)]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {breadcrumbs.length > 0 && (
          <div className="mb-4">
            <Breadcrumbs items={breadcrumbs} />
          </div>
        )}
        {eyebrow && (
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#F5C928]/15 text-[#F5C928] border border-[#F5C928]/30 mb-3">
            {eyebrow}
          </span>
        )}
        <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight max-w-3xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-3 text-slate-200 text-sm sm:text-base max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}
