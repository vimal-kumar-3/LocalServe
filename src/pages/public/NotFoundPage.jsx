import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PublicLayout } from '../../components/layout/AppShell';
import { PrimaryButton } from '../../components/ui/Buttons';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-4 py-24 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta mb-2">
          Page not found
        </p>
        <h1 className="font-display text-4xl font-semibold text-brown">
          We couldn’t find that ticket.
        </h1>
        <p className="mt-3 text-sm text-cocoa leading-relaxed">
          The page you are looking for may have moved or does not exist in this preview.
        </p>
        <div className="mt-7">
          <PrimaryButton onClick={() => navigate('/')}>
            <ArrowLeft className="w-4 h-4" />
            Return home
          </PrimaryButton>
        </div>
      </div>
    </PublicLayout>
  );
}
