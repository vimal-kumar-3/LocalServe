import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ClipboardCheck,
  MapPin,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/AppShell';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { ServiceCard } from '../../components/ui/ServiceCard';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { useApp } from '../../context/AppContext';

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Tell us what needs fixing.',
    description:
      'Pick a service category, describe the repair, choose your address and preferred slot, and review your service ticket.',
    stamp: 'REQUESTED',
  },
  {
    number: '02',
    title: 'A trusted professional accepts your request.',
    description:
      'Your ticket goes out to verified local professionals for that trade. The first available pro to accept takes the job.',
    stamp: 'ACCEPTED',
  },
  {
    number: '03',
    title: 'Get it fixed and pay after the job.',
    description:
      'Follow every stage on your ticket—from on the way to arrived and in progress—and settle payment once the work is done.',
    stamp: 'COMPLETED',
  },
];

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Verified professionals',
    description:
      'Every applicant submits identity and trade details reviewed by our admin team before they can accept jobs. ID documents stay strictly private.',
  },
  {
    icon: ClipboardCheck,
    title: 'Transparent booking status',
    description:
      'Every repair runs like a clear service ticket with live stage updates from requested through accepted, on the way, arrived, in progress, and completed.',
  },
  {
    icon: MapPin,
    title: 'Local service coverage',
    description:
      'Requests are matched by service category and neighborhood so nearby professionals respond with realistic arrival slots.',
  },
  {
    icon: Wallet,
    title: 'Payment after the job',
    description:
      'See starting prices upfront before booking. You do not pay when submitting a ticket—payment happens after the job is finished.',
  },
];

export function LandingPage() {
  const { categories } = useApp();
  const navigate = useNavigate();
  const activeCategories = categories.filter((c) => c.active);

  return (
    <PublicLayout>
      {/* Editorial Hero */}
      <section className="relative bg-paper-subtle border-b border-sand overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ivory border border-sand text-xs font-semibold text-cocoa mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-terracotta" aria-hidden="true" />
                Local home-services marketplace
              </div>

              <h1 className="font-display text-[2.6rem] sm:text-5xl lg:text-[3.75rem] font-semibold text-brown leading-[1.06] tracking-[-0.02em]">
                Your home deserves
                <br />
                the right hands.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-cocoa leading-relaxed max-w-xl">
                Trusted local professionals for every repair, fix, and little thing that makes a house feel like home.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <PrimaryButton size="lg" onClick={() => navigate('/book')}>
                  Book a Service
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </PrimaryButton>
                <SecondaryButton
                  size="lg"
                  onClick={() => {
                    const el = document.getElementById('how-it-works');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                >
                  How it works
                </SecondaryButton>
              </div>

              <p className="mt-6 text-xs text-cocoa flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>Fix it, Book it, Done.</span>
                <span className="text-sand-deep" aria-hidden="true">•</span>
                <span>Starting prices shown upfront</span>
                <span className="text-sand-deep" aria-hidden="true">•</span>
                <span>Pay after the job</span>
              </p>
            </motion.div>

            {/* Custom editorial workshop artwork */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative mx-auto max-w-xl">
                <div className="rounded-takumi-lg border border-sand-deep bg-[#FCEFD9] p-2 sm:p-3 shadow-ticket overflow-hidden">
                  <img
                    src="/images/hero-workshop.jpg"
                    alt="Warm editorial illustration of a sunlit home entryway and wooden workbench with neatly arranged repair tools"
                    className="w-full h-auto rounded-takumi object-cover art-blend scale-[1.04]"
                  />
                </div>
                <div className="hidden sm:flex items-center justify-between px-4 py-2.5 mt-3 rounded-takumi-sm bg-white border border-sand shadow-card text-xs">
                  <span className="font-semibold text-brown">
                    Electrician · Plumber · Carpenter · Painter · AC Repair
                  </span>
                  <StatusStamp status="REQUESTED" size="sm" flat />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-2">
              Everyday home trades
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight">
              What needs a hand today?
            </h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brown hover:text-terracotta-deep transition-colors"
          >
            Browse all services
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {activeCategories.map((cat) => (
            <ServiceCard
              key={cat.id}
              category={cat}
              onSelect={(c) => navigate(`/book?service=${encodeURIComponent(c.id)}`)}
            />
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="bg-ivory border-y border-sand scroll-mt-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-2">
              Simple service tickets
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight">
              How Takumi works
            </h2>
            <p className="mt-3 text-base text-cocoa leading-relaxed">
              No guesswork, no endless back-and-forth. Book in three calm steps and follow your repair ticket right to completion.
            </p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {/* Subtle connecting ticket rail on desktop */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-11 left-[16%] right-[16%] border-t-2 border-dashed border-sand-deep pointer-events-none"
            />

            {HOW_IT_WORKS_STEPS.map((step) => (
              <div
                key={step.number}
                className="relative rounded-takumi bg-white border border-sand p-6 shadow-card flex flex-col"
              >
                <div className="flex items-center justify-between gap-3 mb-5">
                  <span className="w-11 h-11 rounded-xl bg-cream border border-sand-deep font-display text-xl font-semibold text-terracotta-deep flex items-center justify-center tabular-nums">
                    {step.number}
                  </span>
                  <StatusStamp status={step.stamp} size="sm" />
                </div>
                <h3 className="font-display text-xl font-semibold text-brown leading-snug">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm text-cocoa leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Section — genuine capabilities only */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-2">
              Built for peace of mind
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight leading-tight">
              Quiet reliability, from ticket to finish.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-cocoa leading-relaxed">
              Opening your door to someone for a repair should feel straightforward. Every part of Takumi is designed around clarity before, during, and after the visit.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {TRUST_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-takumi bg-white border border-sand p-5 sm:p-6"
                >
                  <div className="w-10 h-10 rounded-xl bg-ivory border border-sand flex items-center justify-center text-terracotta mb-4">
                    <Icon className="w-5 h-5" strokeWidth={1.8} aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-brown">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm text-cocoa leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Calm dual call-to-action ticket */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="rounded-takumi-lg ticket-surface overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-7 p-7 sm:p-10">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-brown leading-snug">
              Ready to cross that small repair off your list?
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-cocoa leading-relaxed max-w-lg">
              Create a service ticket in under two minutes. No upfront payment required—settle directly after the work is done.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <PrimaryButton size="lg" onClick={() => navigate('/book')}>
                Book a Service
              </PrimaryButton>
              <SecondaryButton size="lg" onClick={() => navigate('/signin')}>
                Sign in
              </SecondaryButton>
            </div>
          </div>

          <div className="md:col-span-5 bg-ivory/80 border-t md:border-t-0 md:border-l border-dashed border-sand-deep p-7 sm:p-10 flex flex-col justify-center">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-cocoa">
              Skilled tradesperson?
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-brown mt-1.5">
              Bring your craft to Takumi.
            </h3>
            <p className="mt-2 text-sm text-cocoa leading-relaxed">
              Apply in four clear steps with private document verification and pick the local jobs that fit your schedule.
            </p>
            <Link
              to="/worker/apply"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta hover:text-terracotta-deep transition-colors"
            >
              Apply to join
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
