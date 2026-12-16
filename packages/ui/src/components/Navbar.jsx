import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LayoutGrid, LogOut, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button.jsx';
import { LanguageSelector } from './LanguageSelector.jsx';
import { NotificationBell } from './NotificationBell.jsx';

export function Navbar({
  siteConfig,
  notifications = [],
  user = null,
  onSignOut,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onNotificationNavigate,
}) {
  const { t } = useTranslation('common');
  const [pagesMenuOpen, setPagesMenuOpen] = useState(false);

  const phones = siteConfig?.phones || ['9205535973', '8260543220'];
  const address = siteConfig?.address?.full || 'Charampa, Bhadrak, Odisha, 756101, India';
  const isDockerWeb = typeof window !== 'undefined' && window.location.port === '8080';
  const adminPortalUrl = isDockerWeb ? 'http://localhost:8081' : 'http://localhost:5174';
  const employeePortalUrl = isDockerWeb ? 'http://localhost:8082' : 'http://localhost:5175';

  const primaryLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/about', label: t('nav.about') },
    { to: '/services', label: t('nav.services') },
    { to: '/industries', label: t('nav.industries') },
  ];

  const companyDropdownLinks = [
    { to: '/why-choose-us', label: t('nav.whyUs') },
    { to: '/team', label: t('nav.team') },
    { to: '/gallery', label: t('nav.gallery') },
    { to: '/testimonials', label: t('nav.testimonials') },
    { to: '/careers', label: t('nav.careers') },
    { to: '/careers/apply', label: 'Apply for Job' },
    { to: '/faqs', label: t('nav.faqs') },
  ];

  const portalPageLinks = [
    { to: '/portal', label: 'Customer Dashboard' },
    { to: '/portal/services', label: 'Portal Services' },
    { to: '/portal/book', label: 'Book Service' },
    { to: '/portal/bookings', label: 'My Bookings' },
    { to: '/portal/request-quote', label: 'Request Quote' },
    { to: '/portal/payments', label: 'Payments' },
    { to: '/portal/invoices', label: 'Invoices' },
    { to: '/portal/profile', label: 'My Profile' },
    { to: '/portal/profile/edit', label: 'Edit Profile' },
    { to: '/portal/addresses', label: 'My Addresses' },
    { to: '/portal/preferences', label: 'Preferences' },
    { to: '/portal/notifications', label: 'Notifications' },
    { to: '/portal/support', label: 'Support Tickets' },
    { to: '/portal/reviews', label: 'Reviews & Ratings' },
    { to: '/portal/settings', label: 'Account Settings' },
  ];

  const authAndRoleLinks = [
    { to: '/login', label: 'Customer Sign In' },
    { to: '/register', label: 'Customer Register' },
    { to: '/forgot-password', label: 'Forgot Password' },
    { href: employeePortalUrl, label: 'Employee Portal' },
    { href: adminPortalUrl, label: 'Admin Portal' },
  ];

  const legalLinks = [
    { to: '/privacy-policy', label: 'Privacy Policy' },
    { to: '/terms-and-conditions', label: 'Terms & Conditions' },
    { to: '/refund-cancellation-policy', label: 'Refund Policy' },
  ];

  const mainNavLinks = [
    ...primaryLinks,
    ...companyDropdownLinks,
    { to: '/contact', label: t('nav.contact') },
    ...(user ? [{ to: '/portal', label: 'Portal' }] : []),
  ];

  const navLinkClass = ({ isActive }) =>
    `px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'text-[#071C42] bg-[#F5C928]/25 font-semibold' : 'text-slate-700 hover:text-[#071C42] hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full shadow-xs">
      {/* Top Utility Bar */}
      <div className="bg-[#071C42] text-slate-200 text-xs border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 truncate">
            <span className="inline-flex items-center gap-1.5 truncate">
              <MapPin className="h-3.5 w-3.5 text-[#19A7A0] shrink-0" />
              <span className="truncate">{address}</span>
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-3">
              {phones.map((phone) => (
                <a
                  key={phone}
                  href={`tel:${phone}`}
                  className="inline-flex items-center gap-1 hover:text-[#F5C928] transition-colors font-medium"
                >
                  <Phone className="h-3 w-3 text-[#F5C928]" />
                  <span>{phone}</span>
                </a>
              ))}
            </div>
            <div className="hidden sm:block">
              <LanguageSelector dark />
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <div className="h-10 w-10 rounded-xl bg-[#071C42] flex items-center justify-center border border-[#F5C928]/60 shadow-sm">
              <ShieldCheck className="h-5 w-5 text-[#F5C928]" />
            </div>
            <div className="leading-tight">
              <span className="block font-display text-lg font-extrabold tracking-tight text-[#071C42]">
                SAFETRUE
              </span>
              <span className="block text-[11px] font-medium text-[#123D78] hidden sm:block">
                {t('brand.tagline')}
              </span>
            </div>
          </Link>

          {/* Right Actions */}
          <div className="flex items-center gap-2 lg:order-3">
            <NotificationBell
              notifications={notifications}
              onMarkRead={onMarkNotificationRead}
              onMarkAllRead={onMarkAllNotificationsRead}
              onNavigate={onNotificationNavigate}
              viewAllPath={user ? '/portal/notifications' : undefined}
            />

            <Link to="/contact?category=quotation" className="hidden sm:inline-flex">
              <Button variant="accent" size="sm">
                {t('nav.requestQuote')}
              </Button>
            </Link>

            {user && onSignOut ? (
              <Button variant="outline" size="sm" onClick={onSignOut}>
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </Button>
            ) : (
              <Link to={user ? '/portal' : '/login'}>
                <Button variant="outline" size="sm">
                  {user ? 'Portal' : 'Sign In'}
                </Button>
              </Link>
            )}

            {/* Corner All Pages Launcher */}
            <div
              className="relative"
              onMouseEnter={() => setPagesMenuOpen(true)}
              onMouseLeave={() => setPagesMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setPagesMenuOpen((v) => !v)}
                title="All Pages & Portals"
                aria-label="All Pages & Portals"
                aria-expanded={pagesMenuOpen}
                className="p-2 rounded-xl border border-slate-200 text-[#071C42] hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>

              {pagesMenuOpen && (
                <div className="absolute right-0 top-full pt-1.5 w-[540px] max-w-[92vw] z-50">
                  <div className="rounded-2xl bg-white shadow-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 max-h-[75vh] overflow-y-auto">
                    <div>
                      <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Customer Portal
                      </p>
                      {portalPageLinks.map((sub) => (
                        <NavLink
                          key={sub.to}
                          to={sub.to}
                          end={sub.to === '/portal'}
                          onClick={() => setPagesMenuOpen(false)}
                          className={({ isActive }) =>
                            `block px-2 py-1.5 rounded-lg text-xs transition-colors ${
                              isActive
                                ? 'bg-[#F7FAFF] text-[#071C42] font-semibold'
                                : 'text-slate-700 hover:bg-[#F7FAFF] hover:text-[#071C42]'
                            }`
                          }
                        >
                          {sub.label}
                        </NavLink>
                      ))}
                    </div>

                    <div>
                      <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Auth &amp; Portals
                      </p>
                      {authAndRoleLinks.map((sub) =>
                        sub.href ? (
                          <a
                            key={sub.href}
                            href={sub.href}
                            onClick={() => setPagesMenuOpen(false)}
                            className="block px-2 py-1.5 rounded-lg text-xs text-slate-700 hover:bg-[#F7FAFF] hover:text-[#071C42] transition-colors"
                          >
                            {sub.label}
                          </a>
                        ) : (
                          <NavLink
                            key={sub.to}
                            to={sub.to}
                            onClick={() => setPagesMenuOpen(false)}
                            className={({ isActive }) =>
                              `block px-2 py-1.5 rounded-lg text-xs transition-colors ${
                                isActive
                                  ? 'bg-[#F7FAFF] text-[#071C42] font-semibold'
                                  : 'text-slate-700 hover:bg-[#F7FAFF] hover:text-[#071C42]'
                              }`
                            }
                          >
                            {sub.label}
                          </NavLink>
                        )
                      )}

                      <p className="px-2 pt-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Legal
                      </p>
                      {legalLinks.map((sub) => (
                        <NavLink
                          key={sub.to}
                          to={sub.to}
                          onClick={() => setPagesMenuOpen(false)}
                          className={({ isActive }) =>
                            `block px-2 py-1.5 rounded-lg text-xs transition-colors ${
                              isActive
                                ? 'bg-[#F7FAFF] text-[#071C42] font-semibold'
                                : 'text-slate-700 hover:bg-[#F7FAFF] hover:text-[#071C42]'
                            }`
                          }
                        >
                          {sub.label}
                        </NavLink>
                      ))}
                    </div>

                    <div>
                      <p className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Public &amp; Company
                      </p>
                      {[...primaryLinks, ...companyDropdownLinks, { to: '/contact', label: t('nav.contact') }].map(
                        (sub) => (
                          <NavLink
                            key={sub.to}
                            to={sub.to}
                            end={sub.to === '/'}
                            onClick={() => setPagesMenuOpen(false)}
                            className={({ isActive }) =>
                              `block px-2 py-1.5 rounded-lg text-xs transition-colors ${
                                isActive
                                  ? 'bg-[#F7FAFF] text-[#071C42] font-semibold'
                                  : 'text-slate-700 hover:bg-[#F7FAFF] hover:text-[#071C42]'
                              }`
                            }
                          >
                            {sub.label}
                          </NavLink>
                        )
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* All Main Page Links (Always visible in main navbar) */}
          <nav
            className="w-full lg:w-auto lg:flex-1 lg:order-2 flex flex-wrap items-center gap-1"
            aria-label="Primary Navigation"
          >
            {mainNavLinks.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.to === '/' || link.to === '/portal'} className={navLinkClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}
