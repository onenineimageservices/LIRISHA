'use client';

import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { SiteNavbar } from '@/components/smartphoto/SiteNavbar';
import { SiteFooter } from '@/components/smartphoto/SiteFooter';
import { CustomCursor } from '@/components/smartphoto/CustomCursor';
import { WhatsAppFloat } from '@/components/smartphoto/WhatsAppFloat';
import { ServiceCategory } from '@/types/content';
import { GeoPricingProvider } from '@/context/GeoPricingContext';

export function SiteShell({
  children,
  initialServices = [],
  showPricing = true,
}: {
  children: React.ReactNode;
  initialServices?: ServiceCategory[];
  showPricing?: boolean;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    if (isAdmin) {
      document.documentElement.classList.add('admin-mode-active');
      document.body.classList.add('admin-mode-active');
    } else {
      document.documentElement.classList.remove('admin-mode-active');
      document.body.classList.remove('admin-mode-active');
    }
    return () => {
      document.documentElement.classList.remove('admin-mode-active');
      document.body.classList.remove('admin-mode-active');
    };
  }, [isAdmin]);

  if (isAdmin) {
    return (
      <div
        key="admin-shell"
        className="h-screen h-[100dvh] max-h-screen w-screen max-w-full overflow-hidden bg-[#160819] text-slate-100 flex flex-col">
        {children}
      </div>
    );
  }

  // Client Login and Client Portal: No public header or footer, full light theme shell
  const isAuthPage = pathname === '/login' || pathname.startsWith('/login');
  const isPortal = pathname.startsWith('/portal');

  if (isAuthPage || isPortal) {
    return (
      <div
        key={isAuthPage ? 'auth-shell' : 'portal-shell'}
        className="min-h-screen min-h-[100dvh] w-full bg-slate-50 text-slate-900 flex flex-col font-sans">
        {children}
      </div>
    );
  }

  return (
    <div
      key="public-shell"
      className="relative min-h-screen flex flex-col bg-white">
      <GeoPricingProvider showPricing={showPricing}>
        <CustomCursor />
        <SiteNavbar initialServices={initialServices} />
        <main className="main-section flex-1 !mt-0">{children}</main>
        <SiteFooter />
        <WhatsAppFloat />
      </GeoPricingProvider>
    </div>
  );
}
