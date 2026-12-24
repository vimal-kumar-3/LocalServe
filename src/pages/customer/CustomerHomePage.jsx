import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, PlusCircle } from 'lucide-react';
import { CustomerLayout } from '../../components/layout/AppShell';
import { PrimaryButton } from '../../components/ui/Buttons';
import { ServiceArtwork } from '../../components/brand/ServiceArtwork';
import { BookingTicket } from '../../components/ui/BookingTicket';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import { ACTIVE_BOOKING_STATUSES, formatCurrency } from '../../utils/format';

export function CustomerHomePage() {
  const { user, categories, bookings } = useApp();
  const navigate = useNavigate();

  const activeCategories = categories.filter((c) => c.active);
  const myBookings = bookings.filter((b) => !user?.id || b.customerId === user.id);
  const activeBookings = myBookings.filter((b) => ACTIVE_BOOKING_STATUSES.includes(b.status));
  const recentBookings = myBookings.slice(0, 3);
  const firstName = user?.name?.split(' ')[0] || 'there';

  const getCategory = (id) => categories.find((c) => c.id === id);

  return (
    <CustomerLayout>
      {/* Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-9">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-1.5">
            Customer home
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight">
            Hello, {firstName}.
          </h1>
          <p className="text-sm sm:text-base text-cocoa mt-1.5">
            Need a quick repair at home? Create a service ticket in a couple of minutes.
          </p>
        </div>
        <PrimaryButton size="lg" onClick={() => navigate('/book')} className="self-start sm:self-auto">
          <PlusCircle className="w-4 h-4" />
          Book a Service
        </PrimaryButton>
      </section>

      {/* Active Booking Highlight */}
      {activeBookings.length > 0 && (
        <section className="mb-10">
          <div className="flex items-center justify-between gap-3 mb-3.5">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-brown">
              Active service ticket
            </h2>
            <Link
              to="/customer/bookings?filter=active"
              className="text-xs sm:text-sm font-semibold text-terracotta hover:text-terracotta-deep inline-flex items-center gap-1"
            >
              View all active ({activeBookings.length})
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <BookingTicket
            booking={activeBookings[0]}
            category={getCategory(activeBookings[0].categoryId)}
            onClick={() => navigate(`/customer/bookings/${activeBookings[0].id}`)}
          />
        </section>
      )}

      {/* Service Categories Quick Grid */}
      <section className="mb-10">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-brown">
            Book by trade
          </h2>
          <Link
            to="/services"
            className="text-xs sm:text-sm font-semibold text-cocoa hover:text-brown inline-flex items-center gap-1"
          >
            See all services
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/book?service=${encodeURIComponent(cat.id)}`)}
              className="group rounded-takumi ticket-surface ticket-surface-interactive p-3.5 text-left flex flex-col items-start gap-2.5"
            >
              <ServiceArtwork category={cat} size="md" className="w-full h-24 sm:h-28" />
              <div className="w-full">
                <p className="font-display text-base font-semibold text-brown group-hover:text-terracotta-deep transition-colors">
                  {cat.name}
                </p>
                <p className="text-xs text-cocoa tabular-nums">
                  from {formatCurrency(cat.startingPrice)}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Bookings */}
      <section>
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-brown">
            Recent bookings
          </h2>
          {myBookings.length > 0 && (
            <Link
              to="/customer/bookings"
              className="text-xs sm:text-sm font-semibold text-cocoa hover:text-brown inline-flex items-center gap-1"
            >
              My Bookings
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {recentBookings.length === 0 ? (
          <EmptyState
            title="No service tickets yet"
            description="When you book an electrician, plumber, carpenter, painter, or AC technician, your tickets will appear here."
            action={
              <PrimaryButton onClick={() => navigate('/book')}>
                Book your first service
              </PrimaryButton>
            }
          />
        ) : (
          <div className="space-y-3.5">
            {recentBookings.map((b) => (
              <BookingTicket
                key={b.id}
                booking={b}
                category={getCategory(b.categoryId)}
                compact
                onClick={() => navigate(`/customer/bookings/${b.id}`)}
              />
            ))}
          </div>
        )}
      </section>
    </CustomerLayout>
  );
}
