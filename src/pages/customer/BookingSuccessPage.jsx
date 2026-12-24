import React from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, Clock, MapPin } from 'lucide-react';
import { PublicLayout } from '../../components/layout/AppShell';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../utils/format';

export function BookingSuccessPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { bookings, categories } = useApp();

  const booking = location.state?.booking || bookings.find((b) => b.id === id);
  const category = categories.find((c) => c.id === booking?.categoryId);

  return (
    <PublicLayout>
      <div className="max-w-xl mx-auto px-4 py-14 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-takumi-lg ticket-surface overflow-hidden text-center"
        >
          <div className="bg-ivory/80 border-b border-sand px-6 py-10 flex flex-col items-center">
            {/* Tasteful ink-stamp press animation */}
            <motion.div
              initial={{ scale: 1.55, opacity: 0, rotate: -10 }}
              animate={{ scale: 1, opacity: 1, rotate: -2 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.14 }}
              className="mb-5"
            >
              <StatusStamp
                status="REQUESTED"
                className="px-5 py-2.5 text-sm border-2"
              />
            </motion.div>

            <p className="text-xs font-bold uppercase tracking-[0.14em] text-cocoa tabular-nums">
              Ticket {booking?.ticketNumber || 'Created'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-brown mt-2 leading-snug">
              Your request is on its way to local professionals.
            </h1>
            <p className="text-sm text-cocoa mt-3 max-w-md leading-relaxed">
              Verified {category?.name?.toLowerCase() || 'local'} professionals nearby can now view your request. You are waiting for the first available pro to accept.
            </p>
          </div>

          {booking && (
            <div className="px-6 py-6 text-left space-y-3 text-sm bg-white">
              <div className="flex justify-between gap-4">
                <span className="text-cocoa">Service</span>
                <span className="font-semibold text-brown text-right">{category?.name} · {booking.workType}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-cocoa inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Date
                </span>
                <span className="font-semibold text-brown">{formatDate(booking.date)}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-cocoa inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Slot
                </span>
                <span className="font-semibold text-brown tabular-nums">{booking.timeSlot}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-cocoa inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" /> Area
                </span>
                <span className="font-semibold text-brown text-right">{booking.area}</span>
              </div>
              {booking.startOtp && (
                <div className="flex items-center justify-between gap-4 pt-3 mt-2 border-t border-dashed border-sand-deep">
                  <span className="text-cocoa font-semibold">Start-work OTP</span>
                  <span className="px-3 py-1 rounded-lg bg-ochre-soft border border-ochre/50 font-display text-lg font-bold tracking-[0.22em] text-brown tabular-nums">
                    {booking.startOtp}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="px-6 py-5 bg-cream border-t border-dashed border-sand-deep flex flex-col sm:flex-row gap-3 justify-center">
            {booking && (
              <PrimaryButton onClick={() => navigate(`/customer/bookings/${booking.id}`)}>
                Track this ticket
                <ArrowRight className="w-4 h-4" />
              </PrimaryButton>
            )}
            <SecondaryButton onClick={() => navigate('/customer/bookings')}>
              View all bookings
            </SecondaryButton>
          </div>
        </motion.div>

        <p className="text-xs text-cocoa text-center mt-5">
          Preview note: this ticket is saved locally in your browser. To see it as a worker,{' '}
          <Link to="/signin?tab=worker" className="text-terracotta font-semibold underline">
            switch to the Worker tab
          </Link>
          .
        </p>
      </div>
    </PublicLayout>
  );
}
