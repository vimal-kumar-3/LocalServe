import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { PublicLayout } from '../../components/layout/AppShell';
import { ServiceArtwork } from '../../components/brand/ServiceArtwork';
import { PrimaryButton } from '../../components/ui/Buttons';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/format';

export function ServicesPage() {
  const { categories } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activeCategories;
    return activeCategories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.workTypes || []).some((w) => w.toLowerCase().includes(q))
    );
  }, [activeCategories, query]);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-2">
              Service directory
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight">
              Browse home services
            </h1>
            <p className="mt-2.5 text-base text-cocoa leading-relaxed">
              Choose a trade or pick a common repair below to jump straight into a pre-filled service ticket.
            </p>
          </div>

          <div className="relative w-full md:w-80 shrink-0">
            <Search
              className="w-4 h-4 text-cocoa absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search fan, leak, hinge, AC…"
              aria-label="Search services and repair types"
              className="w-full min-h-[46px] rounded-takumi-sm bg-white border border-sand-deep pl-10 pr-4 text-sm text-brown placeholder:text-cocoa-light focus:border-terracotta focus:ring-2 focus:ring-terracotta/20 focus:outline-none"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No matching services found"
            description="Try searching for another repair like wiring, tap, door, wall paint, or AC filter."
            action={
              <PrimaryButton size="sm" onClick={() => setQuery('')}>
                Clear search
              </PrimaryButton>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filtered.map((cat) => (
              <article
                key={cat.id}
                className="group rounded-takumi ticket-surface p-5 sm:p-6 flex flex-col gap-5"
              >
                <div className="flex flex-col sm:flex-row gap-5 items-start">
                  <ServiceArtwork category={cat} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="font-display text-2xl font-semibold text-brown">
                        {cat.name}
                      </h2>
                      <span className="text-sm font-semibold text-terracotta-deep tabular-nums">
                        Starting at {formatCurrency(cat.startingPrice)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-cocoa leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </div>

                {cat.workTypes?.length > 0 && (
                  <div className="pt-4 border-t border-sand/80">
                    <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-cocoa mb-2.5">
                      Common work requests
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {cat.workTypes.map((wt) => (
                        <button
                          key={wt}
                          type="button"
                          onClick={() =>
                            navigate(
                              `/book?service=${encodeURIComponent(cat.id)}&work=${encodeURIComponent(wt)}`
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-ivory border border-sand hover:border-terracotta/50 hover:bg-terracotta-soft/40 text-xs font-semibold text-brown transition-colors text-left"
                        >
                          {wt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-auto pt-3 flex items-center justify-between gap-4">
                  <span className="text-xs text-cocoa">
                    Pay after the job is finished
                  </span>
                  <PrimaryButton
                    size="sm"
                    onClick={() => navigate(`/book?service=${encodeURIComponent(cat.id)}`)}
                  >
                    Book {cat.name}
                    <ArrowRight className="w-4 h-4" />
                  </PrimaryButton>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
