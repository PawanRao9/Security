import { create } from 'zustand';

export const useAppStore = create((set) => ({
  quoteModalOpen: false,
  selectedServiceSlug: 'security-guard-services',
  selectedIndustry: 'Corporate Offices',
  openQuoteModal: (serviceSlug = 'security-guard-services', industry = 'Corporate Offices') =>
    set({
      quoteModalOpen: true,
      selectedServiceSlug: serviceSlug || 'security-guard-services',
      selectedIndustry: industry || 'Corporate Offices',
    }),
  closeQuoteModal: () => set({ quoteModalOpen: false }),
}));
