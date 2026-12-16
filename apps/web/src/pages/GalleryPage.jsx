import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Maximize2 } from 'lucide-react';
import { Card, Filters, Modal } from '@safetrue/ui';
import { PageHeader } from '../components/PageHeader.jsx';

const GALLERY_ITEMS = [
  {
    id: 'hero-guard',
    title: 'Corporate Perimeter Officer Readiness',
    category: 'Security Personnel',
    image: '/images/hero-guard.svg',
    caption: 'Disciplined uniformed security personnel equipped for corporate campus access control.',
  },
  {
    id: 'service-guard',
    title: 'Lobby & Visitor Verification Desk',
    category: 'Security Personnel',
    image: '/images/service-guard.svg',
    caption: 'Structured visitor screening and logbook management at institutional entrances.',
  },
  {
    id: 'service-cctv',
    title: 'Multi-Screen CCTV Surveillance Command',
    category: 'CCTV & Command',
    image: '/images/service-cctv.svg',
    caption: 'Centralized HD/IP camera monitoring and NVR surveillance infrastructure.',
  },
  {
    id: 'service-manpower',
    title: 'Skilled & Support Workforce Deployment',
    category: 'Manpower',
    image: '/images/service-manpower.svg',
    caption: 'Verified facility technicians, helpers, and operational support teams.',
  },
  {
    id: 'service-k9',
    title: 'K9 Dog Squad & Handler Patrol',
    category: 'K9 Dog Squad',
    image: '/images/service-k9.svg',
    caption: 'Trained canine detection and perimeter patrol units for high-security venues.',
  },
  {
    id: 'service-advanced',
    title: 'Biometric & RFID Turnstile Integration',
    category: 'Access Systems',
    image: '/images/service-advanced.svg',
    caption: 'Modern biometric, RFID, and automated access barrier architecture.',
  },
  {
    id: 'about-command',
    title: 'Consultancy & Risk Assessment Room',
    category: 'CCTV & Command',
    image: '/images/about-command.svg',
    caption: 'Site risk mapping and deployment planning for Bhadrak and regional clients.',
  },
];

export function GalleryPage() {
  const { t } = useTranslation('common');
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedItem, setSelectedItem] = useState(null);

  const filterOptions = useMemo(() => {
    const cats = Array.from(new Set(GALLERY_ITEMS.map((g) => g.category)));
    return [{ value: 'all', label: 'All Visuals' }, ...cats.map((c) => ({ value: c, label: c }))];
  }, []);

  const visibleItems = useMemo(() => {
    if (activeCategory === 'all') return GALLERY_ITEMS;
    return GALLERY_ITEMS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  return (
    <div>
      <PageHeader
        eyebrow="Operational Visual Showcase"
        title={t('nav.gallery')}
        subtitle="Explore SAFETRUE security divisions, electronic surveillance setups, K9 units, and access control architecture."
        breadcrumbs={[{ label: t('nav.gallery') }]}
      />

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <Filters options={filterOptions} activeValue={activeCategory} onChange={setActiveCategory} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleItems.map((item) => (
            <Card key={item.id} hover className="overflow-hidden group">
              <button
                type="button"
                onClick={() => setSelectedItem(item)}
                className="w-full text-left cursor-pointer"
              >
                <div className="relative h-56 bg-[#071C42] overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 right-3 p-2 rounded-lg bg-[#071C42]/80 text-white">
                    <Maximize2 className="h-4 w-4" />
                  </span>
                </div>
                <div className="p-5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#19A7A0]">
                    {item.category}
                  </span>
                  <h2 className="text-base font-bold text-[#071C42] mt-1">{item.title}</h2>
                  <p className="text-xs text-slate-600 mt-1.5">{item.caption}</p>
                </div>
              </button>
            </Card>
          ))}
        </div>
      </section>

      <Modal
        open={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.title}
        subtitle={selectedItem?.category}
        maxWidth="max-w-3xl"
      >
        {selectedItem && (
          <div className="space-y-4">
            <img
              src={selectedItem.image}
              alt={selectedItem.title}
              className="w-full rounded-xl border border-slate-200"
            />
            <p className="text-sm text-slate-600">{selectedItem.caption}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
