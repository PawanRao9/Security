import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function Footer({ siteConfig }) {
  const { t } = useTranslation('common');
  const year = new Date().getFullYear();

  const phones = siteConfig?.phones || ['9205535973', '8260543220'];
  const address = siteConfig?.address?.full || 'Charampa, Bhadrak, Odisha, 756101, India';
  const email = siteConfig?.email || null;
  const officeHours = siteConfig?.officeHours || null;

  return (
    <footer className="bg-[#071C42] text-slate-200 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-xl bg-[#123D78] flex items-center justify-center border border-[#F5C928]/60">
                <ShieldCheck className="h-6 w-6 text-[#F5C928]" />
              </div>
              <div>
                <p className="font-display font-bold text-white text-base leading-tight">SAFETRUE</p>
                <p className="text-xs text-[#F5C928]">{t('brand.tagline')}</p>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
              {t('footer.description')}
            </p>
            <p className="text-[11px] text-slate-400">{t('footer.unconfirmedNote')}</p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              {t('footer.quickLinks')}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/about" className="hover:text-[#F5C928] transition-colors">{t('nav.about')}</Link></li>
              <li><Link to="/industries" className="hover:text-[#F5C928] transition-colors">{t('nav.industries')}</Link></li>
              <li><Link to="/why-choose-us" className="hover:text-[#F5C928] transition-colors">{t('nav.whyUs')}</Link></li>
              <li><Link to="/team" className="hover:text-[#F5C928] transition-colors">{t('nav.team')}</Link></li>
              <li><Link to="/gallery" className="hover:text-[#F5C928] transition-colors">{t('nav.gallery')}</Link></li>
              <li><Link to="/careers" className="hover:text-[#F5C928] transition-colors">{t('nav.careers')}</Link></li>
              <li><Link to="/faqs" className="hover:text-[#F5C928] transition-colors">{t('nav.faqs')}</Link></li>
            </ul>
          </div>

          {/* Service Links */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              {t('footer.serviceLinks')}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/services/security-guard-services" className="hover:text-[#F5C928] transition-colors">
                  Security Guard Services
                </Link>
              </li>
              <li>
                <Link to="/services/cctv-installation-surveillance" className="hover:text-[#F5C928] transition-colors">
                  CCTV Installation & Surveillance
                </Link>
              </li>
              <li>
                <Link to="/services/manpower-supply" className="hover:text-[#F5C928] transition-colors">
                  Skilled & Unskilled Manpower
                </Link>
              </li>
              <li>
                <Link to="/services/dog-squad-services" className="hover:text-[#F5C928] transition-colors">
                  Dog Squad Services
                </Link>
              </li>
              <li>
                <Link to="/services/advanced-security-solutions" className="hover:text-[#F5C928] transition-colors">
                  Advanced Security Solutions
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Legal */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
              {t('footer.contactInfo')}
            </h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#19A7A0] shrink-0 mt-0.5" />
                <span>{address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-[#F5C928] shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  {phones.map((p) => (
                    <a key={p} href={`tel:${p}`} className="hover:text-[#F5C928] font-medium">
                      {p}
                    </a>
                  ))}
                </div>
              </li>
              {email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="h-4 w-4 text-[#19A7A0] shrink-0 mt-0.5" />
                  <a href={`mailto:${email}`} className="hover:text-[#F5C928]">
                    {email}
                  </a>
                </li>
              )}
              {officeHours && (
                <li className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-[#19A7A0] shrink-0 mt-0.5" />
                  <span>{officeHours}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>{t('footer.rights', { year })}</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy-policy" className="hover:text-white">{t('footer.privacy')}</Link>
            <Link to="/terms-and-conditions" className="hover:text-white">{t('footer.terms')}</Link>
            <Link to="/refund-cancellation-policy" className="hover:text-white">{t('footer.refund')}</Link>
            <Link to="/maintenance" className="hover:text-white">{t('footer.maintenance')}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
