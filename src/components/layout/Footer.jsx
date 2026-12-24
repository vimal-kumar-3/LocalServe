import React from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { TakumiLogo } from '../brand/TakumiLogo';
import { useApp } from '../../context/AppContext';

export function Footer() {
  const { categories, resetPreviewData } = useApp();
  const activeCategories = categories.filter((c) => c.active);

  return (
    <footer className="bg-ivory border-t border-sand mt-16 sm:mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <TakumiLogo size="md" showTagline />
            <p className="mt-4 text-sm text-cocoa leading-relaxed max-w-xs">
              Connecting households with verified local electricians, plumbers, carpenters, painters, and AC repair professionals.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.12em] text-brown mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-cocoa">
              <li><Link to="/" className="hover:text-terracotta-deep transition-colors">Home</Link></li>
              <li><Link to="/services" className="hover:text-terracotta-deep transition-colors">All Services</Link></li>
              <li><Link to="/#how-it-works" className="hover:text-terracotta-deep transition-colors">How it works</Link></li>
              <li><Link to="/book" className="hover:text-terracotta-deep transition-colors">Book a Service</Link></li>
              <li><Link to="/signin" className="hover:text-terracotta-deep transition-colors">Sign in</Link></li>
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.12em] text-brown mb-4">
              Services
            </h3>
            <ul className="space-y-2.5 text-sm text-cocoa">
              {activeCategories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/book?service=${encodeURIComponent(cat.id)}`}
                    className="hover:text-terracotta-deep transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* For Professionals & Preview Info */}
          <div>
            <h3 className="font-sans text-xs font-bold uppercase tracking-[0.12em] text-brown mb-4">
              For Professionals & Ops
            </h3>
            <ul className="space-y-2.5 text-sm text-cocoa">
              <li><Link to="/worker/apply" className="hover:text-terracotta-deep transition-colors">Apply to join Takumi</Link></li>
              <li><Link to="/worker/status" className="hover:text-terracotta-deep transition-colors">Check application status</Link></li>
              <li><Link to="/worker/dashboard" className="hover:text-terracotta-deep transition-colors">Worker workspace</Link></li>
              <li><Link to="/admin" className="hover:text-terracotta-deep transition-colors">Admin operations</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-sand flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-cocoa">
          <p>
            © {new Date().getFullYear()} Takumi. Frontend preview mode — actions are stored locally in your browser.
          </p>
          <button
            type="button"
            onClick={resetPreviewData}
            className="inline-flex items-center gap-1.5 text-cocoa hover:text-brown font-semibold self-start sm:self-auto transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset local preview data
          </button>
        </div>
      </div>
    </footer>
  );
}
