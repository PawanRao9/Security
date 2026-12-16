import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { EmptyState, Filters, SearchBar } from '@safetrue/ui';
import { publicApi } from '../services/api.js';
import { PageHeader } from '../components/PageHeader.jsx';

export function FaqsPage() {
  const { t } = useTranslation('common');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [openIdx, setOpenIdx] = useState(0);

  const { data: faqs = [] } = useQuery({
    queryKey: ['faqs'],
    queryFn: publicApi.getFaqs,
  });

  const categories = useMemo(() => {
    const unique = Array.from(new Set(faqs.map((f) => f.category)));
    return [{ value: 'all', label: 'All Topics' }, ...unique.map((c) => ({ value: c, label: c }))];
  }, [faqs]);

  const filtered = useMemo(() => {
    return faqs.filter((f) => {
      const catMatch = category === 'all' || f.category === category;
      const q = search.trim().toLowerCase();
      if (!q) return catMatch;
      return catMatch && (f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q));
    });
  }, [faqs, category, search]);

  return (
    <div>
      <PageHeader
        eyebrow="Help & Knowledge Base"
        title={t('nav.faqs')}
        subtitle="Answers to common questions about SAFETRUE deployment, screening, CCTV systems, and quotations."
        breadcrumbs={[{ label: t('nav.faqs') }]}
      />

      <section className="py-14 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Filters options={categories} activeValue={category} onChange={setCategory} />
          <SearchBar value={search} onChange={setSearch} placeholder={t('actions.searchPlaceholder')} className="sm:w-64" />
        </div>

        {filtered.length === 0 ? (
          <EmptyState title={t('states.emptyTitle')} description="No matching FAQs found." />
        ) : (
          <div className="space-y-3">
            {filtered.map((faq, idx) => {
              const open = openIdx === idx;
              return (
                <div key={idx} className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(open ? -1 : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-[#071C42] cursor-pointer"
                  >
                    <div>
                      <span className="block text-[11px] font-semibold uppercase text-[#19A7A0] mb-0.5">
                        {faq.category}
                      </span>
                      <span>{faq.question}</span>
                    </div>
                    <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>
                  {open && <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">{faq.answer}</div>}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
