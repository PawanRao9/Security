import React, { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  ChevronDown,
  Phone,
  Quote,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Button, Card, EmptyState, ServiceCard, SkeletonCard } from '@safetrue/ui';
import { publicApi } from '../services/api.js';
import { DeploymentEstimator } from '../components/DeploymentEstimator.jsx';

export function HomePage() {
  const { t } = useTranslation(['home', 'common', 'services']);
  const { siteConfig } = useOutletContext() || {};
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const { data: services = [], isLoading: loadingServices } = useQuery({
    queryKey: ['services'],
    queryFn: publicApi.getServices,
  });

  const { data: industries = [] } = useQuery({
    queryKey: ['industries'],
    queryFn: publicApi.getIndustries,
  });

  const { data: faqs = [] } = useQuery({
    queryKey: ['faqs'],
    queryFn: publicApi.getFaqs,
  });

  const whyPoints = t('home:whyChoose.points', { returnObjects: true }) || [];
  const pillars = t('home:operationalHighlights.pillars', { returnObjects: true }) || [];
  const steps = t('home:howItWorks.steps', { returnObjects: true }) || [];
  const verifiedStats = siteConfig?.verifiedStats || [];
  const testimonials = (siteConfig?.testimonials || []).filter((item) => item.verified !== false);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#071C42] via-[#0B2657] to-[#123D78] text-white overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-25 bg-[radial-gradient(circle_at_80%_20%,#19A7A0,transparent_45%)]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-22 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#F5C928]/15 text-[#F5C928] border border-[#F5C928]/35 mb-5">
                <ShieldCheck className="h-4 w-4" />
                {t('home:hero.badge')}
              </span>
              <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold leading-[1.12] tracking-tight">
                {t('home:hero.headline')}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
                {t('home:hero.subheadline')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link to="/services">
                  <Button variant="accent" size="lg">
                    {t('home:hero.primaryCta')}
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
                <Link to="/contact?category=quotation">
                  <Button
                    variant="outline"
                    size="lg"
                    className="bg-white/10 text-white border-white/30 hover:bg-white hover:text-[#071C42]"
                  >
                    {t('home:hero.secondaryCta')}
                  </Button>
                </Link>
              </div>

              <div className="mt-9 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
                {[t('home:hero.trustPill1'), t('home:hero.trustPill2'), t('home:hero.trustPill3')].map(
                  (pill, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/8 border border-white/15"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#19A7A0] shrink-0" />
                      <span className="text-slate-100 font-medium">{pill}</span>
                    </div>
                  )
                )}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="relative rounded-3xl overflow-hidden border border-[#19A7A0]/40 shadow-2xl bg-[#071C42]">
                <img
                  src="/images/hero-guard.svg"
                  alt="SAFETRUE Uniformed Security Officer"
                  className="w-full h-auto block"
                />
                <div className="absolute bottom-4 left-4 right-4 bg-[#071C42]/90 backdrop-blur-md border border-white/15 rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#F5C928]">Charampa, Bhadrak, Odisha</p>
                    <p className="text-sm font-bold text-white">{t('common:brand.tagline')}</p>
                  </div>
                  <a
                    href="tel:9205535973"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#19A7A0] text-white text-xs font-semibold hover:bg-[#148c86]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    9205535973
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Company Introduction */}
      <section className="py-16 md:py-20 bg-white border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <img
              src="/images/about-command.svg"
              alt="SAFETRUE Security Operations & Consultancy Center"
              className="rounded-2xl shadow-lg border border-slate-200 w-full"
              loading="lazy"
            />
          </div>
          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#19A7A0]">
              {t('home:intro.eyebrow')}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071C42] mt-2">
              {t('home:intro.title')}
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed text-sm sm:text-base">
              {t('home:intro.body')}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/about">
                <Button variant="primary">
                  {t('home:intro.cta')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/why-choose-us">
                <Button variant="outline">{t('common:nav.whyUs')}</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Services */}
      <section className="py-16 md:py-20 bg-[#F7FAFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#19A7A0]">
                {t('home:featuredServices.eyebrow')}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071C42] mt-2">
                {t('home:featuredServices.title')}
              </h2>
              <p className="text-slate-600 mt-2 max-w-2xl text-sm sm:text-base">
                {t('home:featuredServices.subtitle')}
              </p>
            </div>
            <Link to="/services" className="shrink-0">
              <Button variant="outline">
                {t('common:nav.exploreServices')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          {loadingServices ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((svc) => (
                <ServiceCard
                  key={svc.slug}
                  service={svc}
                  title={t(`services:items.${svc.slug}.title`, { defaultValue: svc.title })}
                  shortDescription={t(`services:items.${svc.slug}.shortDescription`, {
                    defaultValue: svc.shortDescription,
                  })}
                  features={t(`services:items.${svc.slug}.features`, {
                    returnObjects: true,
                    defaultValue: svc.features,
                  })}
                  learnMoreLabel={t('common:actions.viewDetails')}
                  quoteLabel={t('common:nav.requestQuote')}
                />
              ))}
            </div>
          )}
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
          <DeploymentEstimator />
        </div>
      </section>

      {/* Why Choose SAFETRUE */}
      <section className="py-16 md:py-20 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-[#19A7A0]">
              {t('home:whyChoose.eyebrow')}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071C42] mt-2">
              {t('home:whyChoose.title')}
            </h2>
            <p className="text-slate-600 mt-2 text-sm sm:text-base">{t('home:whyChoose.subtitle')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.isArray(whyPoints) &&
              whyPoints.map((pt, idx) => (
                <Card key={idx} hover className="p-6">
                  <div className="h-11 w-11 rounded-xl bg-[#071C42] text-[#F5C928] flex items-center justify-center mb-4">
                    <Shield className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#071C42] mb-2">{pt.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{pt.description}</p>
                </Card>
              ))}
          </div>
        </div>
      </section>

      {/* Operational Readiness / Verified Stats Only */}
      <section className="py-16 bg-[#071C42] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-[#F5C928]">
              {t('home:operationalHighlights.eyebrow')}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold mt-2">
              {t('home:operationalHighlights.title')}
            </h2>
            <p className="text-slate-300 mt-2 text-sm">{t('home:operationalHighlights.subtitle')}</p>
          </div>

          {verifiedStats.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {verifiedStats.map((stat, idx) => (
                <div key={idx} className="rounded-2xl bg-[#123D78]/60 border border-white/15 p-6">
                  <p className="font-display text-3xl font-extrabold text-[#F5C928]">{stat.value}</p>
                  <p className="text-sm font-semibold text-white mt-1">{stat.label}</p>
                  {stat.note && <p className="text-xs text-slate-300 mt-1">{stat.note}</p>}
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.isArray(pillars) &&
                pillars.map((pillar, idx) => (
                  <div key={idx} className="rounded-2xl bg-white/6 border border-white/15 p-6">
                    <Award className="h-6 w-6 text-[#19A7A0] mb-3" />
                    <h3 className="text-base font-bold text-white">{pillar.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
          <DeploymentEstimator />
        </div>
      </section>

      {/* Industries Served */}
      <section className="py-16 md:py-20 bg-[#F7FAFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#19A7A0]">
                {t('home:industries.eyebrow')}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071C42] mt-2">
                {t('home:industries.title')}
              </h2>
              <p className="text-slate-600 mt-2 max-w-2xl text-sm sm:text-base">
                {t('home:industries.subtitle')}
              </p>
            </div>
            <Link to="/industries">
              <Button variant="outline">
                {t('common:actions.learnMore')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {industries.map((ind) => (
              <Link key={ind.slug} to="/industries">
                <Card hover className="p-5 h-full flex flex-col justify-between">
                  <div className="h-9 w-9 rounded-lg bg-[#123D78]/10 text-[#123D78] flex items-center justify-center mb-3">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-[#071C42]">{ind.name}</h3>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{ind.summary}</p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How Our Services Work */}
      <section className="py-16 md:py-20 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-[#19A7A0]">
              {t('home:howItWorks.eyebrow')}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071C42] mt-2">
              {t('home:howItWorks.title')}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.isArray(steps) &&
              steps.map((item, idx) => (
                <div key={idx} className="relative rounded-2xl bg-[#F7FAFF] border border-slate-200 p-6">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5C928] text-[#071C42] font-display font-extrabold text-sm mb-4">
                    {item.step}
                  </span>
                  <h3 className="font-bold text-base text-[#071C42] mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* Genuine Testimonials Section */}
      <section className="py-16 md:py-20 bg-[#F7FAFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-[#19A7A0]">
              {t('home:testimonials.eyebrow')}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071C42] mt-2">
              {t('home:testimonials.title')}
            </h2>
          </div>

          {testimonials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((item, idx) => (
                <Card key={idx} className="p-6 flex flex-col justify-between">
                  <div>
                    <Quote className="h-7 w-7 text-[#F5C928] mb-3" />
                    <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <p className="text-sm font-bold text-[#071C42]">{item.clientName}</p>
                    <p className="text-xs text-slate-500">
                      {[item.role, item.organization].filter(Boolean).join(' • ')}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title={t('home:testimonials.emptyTitle')}
              description={t('home:testimonials.emptyBody')}
              action={
                <Link to="/contact?category=general">
                  <Button variant="primary" size="sm">
                    {t('home:testimonials.requestReference')}
                  </Button>
                </Link>
              }
            />
          )}
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
          <DeploymentEstimator />
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 md:py-20 bg-white border-t border-slate-200/70">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#19A7A0]">
                {t('home:faq.eyebrow')}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#071C42] mt-2">
                {t('home:faq.title')}
              </h2>
            </div>
            <Link to="/faqs" className="text-sm font-semibold text-[#123D78] hover:text-[#071C42]">
              {t('home:faq.viewAll')}
            </Link>
          </div>

          <div className="space-y-3">
            {faqs.slice(0, 4).map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={idx} className="rounded-2xl border border-slate-200 bg-[#F7FAFF] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-[#071C42] text-sm sm:text-base cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 text-[#123D78] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Strong Bottom Contact CTA */}
      <section className="py-16 bg-gradient-to-r from-[#071C42] to-[#123D78] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Sparkles className="h-8 w-8 text-[#F5C928] mx-auto mb-3" />
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold">{t('home:cta.title')}</h2>
          <p className="mt-3 text-slate-200 max-w-2xl mx-auto text-sm sm:text-base">
            {t('home:cta.subtitle')}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/contact?category=quotation">
              <Button variant="accent" size="lg">
                {t('home:cta.primary')}
              </Button>
            </Link>
            <a href="tel:9205535973">
              <Button
                variant="outline"
                size="lg"
                className="bg-white/10 text-white border-white/30 hover:bg-white hover:text-[#071C42]"
              >
                <Phone className="h-4 w-4" />
                {t('home:cta.secondary')}
              </Button>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
