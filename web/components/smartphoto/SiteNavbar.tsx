'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSettings } from '@/context/SettingsContext';
import { ServiceCategory } from '@/types/content';
import { getServicesResult } from '@/lib/api/content';
import { normalizeFaIcon } from '@/lib/icons';
import { COMPANY_FACTS } from '@/constants/companyFacts';
import { buildWhatsAppUrl } from '@/lib/whatsapp';
import { useShowPricing } from '@/context/GeoPricingContext';
import { filterPricingLinks } from '@/lib/geoPricing';

export interface SiteNavbarProps {
  initialServices?: ServiceCategory[];
}

/**
 * Drop malformed CMS entries (nulls, missing names/ids, non-array
 * subServices/deliverables, non-string links) so the navbar never crashes
 * or renders blank rows on bad backend data.
 */
function sanitizeServices(input: unknown): ServiceCategory[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter(
      (srv): srv is ServiceCategory =>
        Boolean(srv) &&
        typeof srv === 'object' &&
        typeof srv.name === 'string' &&
        srv.name.trim().length > 0 &&
        (typeof srv.id === 'string' || typeof srv.slug === 'string') &&
        srv.isActive !== false
    )
    .map((srv) => ({
      ...srv,
      id: typeof srv.id === 'string' && srv.id ? srv.id : String(srv.slug),
      slug: typeof srv.slug === 'string' ? srv.slug : '',
      subServices: (Array.isArray(srv.subServices) ? srv.subServices : []).filter(
        (sub: any) =>
          (typeof sub === 'string' && sub.trim().length > 0) ||
          (Boolean(sub) &&
            typeof sub === 'object' &&
            ((typeof sub.name === 'string' && sub.name.trim().length > 0) ||
              (typeof sub.title === 'string' && sub.title.trim().length > 0)))
      ),
      deliverables: (Array.isArray(srv.deliverables) ? srv.deliverables : []).filter(
        (d): d is string => typeof d === 'string' && d.trim().length > 0
      ),
    }));
}

export const SiteNavbar: React.FC<SiteNavbarProps> = ({
  initialServices = [],
}) => {
  const { getSettingValue } = useSettings();
  const showPricing = useShowPricing();
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<'services' | null>(null);
  const [activeServiceTab, setActiveServiceTab] = useState<string>(
    () => sanitizeServices(initialServices)[0]?.id || '',
  );
  const [mobileExpandedCat, setMobileExpandedCat] = useState<string | null>(
    null,
  );
  const [services, setServices] = useState<ServiceCategory[]>(() =>
    sanitizeServices(initialServices),
  );
  const dropdownTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const rawLogo = getSettingValue('site_logo', '');
  const logoUrl =
    rawLogo && !/lirisha|camera-logo|SPE-logo/i.test(rawLogo)
      ? rawLogo
      : '/images/onenine-logo-dark.png';
  const siteName = getSettingValue('site_name', 'One Nine');
  const whatsappHref = buildWhatsAppUrl(
    "Hi One Nine team, I'd like to start my 5 free sample edits.",
    getSettingValue('contact_whatsapp', COMPANY_FACTS.contact.whatsappNumber),
  );

  const isTransparentTop = !isScrolled && activeDropdown === null && !isOpen;

  // Preload scrolled/cloud logo so scroll transition is instantaneous
  useEffect(() => {
    if (logoUrl && typeof window !== 'undefined') {
      const preload = new window.Image();
      preload.src = logoUrl;
    }
  }, [logoUrl]);

  // Track scroll position for dynamic glassmorphic elevation
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setServices(sanitizeServices(initialServices));
  }, [initialServices]);

  // Fetch dynamic CMS services directly from backend database
  useEffect(() => {
    let isMounted = true;
    const fetchServices = (skipCache: boolean = false) => {
      getServicesResult(skipCache, false)
        .then((res) => {
          const data = res.data;
          if (isMounted && Array.isArray(data)) {
            const visible = sanitizeServices(data);
            setServices(visible);
            if (visible.length > 0) {
              setActiveServiceTab((prev) =>
                prev && visible.some((s) => s.id === prev || s.slug === prev)
                  ? prev
                  : visible[0].id,
              );
            }
          }
        })
        .catch(() => {});
    };

    if (!Array.isArray(initialServices) || initialServices.length === 0) {
      fetchServices(false);
    }

    const handleCmsUpdate = (e: any) => {
      if (!e.detail || e.detail.type === 'services') {
        fetchServices(true);
      }
    };
    const handleStorage = () => fetchServices(true);

    window.addEventListener('lirisha_cms_update', handleCmsUpdate);
    window.addEventListener('storage', handleStorage);

    return () => {
      isMounted = false;
      window.removeEventListener('lirisha_cms_update', handleCmsUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Close menus on route change
  useEffect(() => {
    setIsOpen(false);
    setActiveDropdown(null);
    setMobileExpandedCat(null);
  }, [pathname]);

  const handleMouseEnter = (name: 'services') => {
    if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
    setActiveDropdown(name);
  };

  const handleMouseLeave = () => {
    dropdownTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 180);
  };

  const closeMobileMenu = () => {
    setIsOpen(false);
    setActiveDropdown(null);
    setMobileExpandedCat(null);
  };

  const showCurvedScrolledHeader =
    isScrolled && activeDropdown === null && !isOpen;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 w-full !p-0 !m-0 transition-all duration-300 ${
        showCurvedScrolledHeader
          ? '!bg-transparent !border-b-0 shadow-none'
          : isScrolled || activeDropdown !== null || isOpen
            ? '!bg-white/95 backdrop-blur-xl !border-b !border-[#E5DCE8] shadow-[0_4px_24px_-4px_rgba(51,22,56,0.08)]'
            : '!bg-gradient-to-b from-[#160819]/75 via-[#160819]/30 to-transparent !border-b-0 shadow-none'
      }`}>
      {/* Hidden SVG clipPath definition matching HeroSectionBlend's concave lens curve */}
      <svg
        width="0"
        height="0"
        className="absolute pointer-events-none"
        aria-hidden="true">
        <defs>
          <clipPath id="navbar-lens-curve" clipPathUnits="objectBoundingBox">
            <path d="M 0,0 L 1,0 L 1,0.80 Q 0.5,1 0,0.80 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Curved White Glass Backdrop with Luminous Violet Rim when scrolled */}
      {showCurvedScrolledHeader && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -bottom-5 sm:-bottom-6 -z-10 drop-shadow-[0_8px_22px_rgba(51,22,56,0.10)]">
          <div
            className="w-full h-full bg-white/95 backdrop-blur-xl"
            style={{
              clipPath: 'url(#navbar-lens-curve)',
              WebkitClipPath: 'url(#navbar-lens-curve)',
            }}
          />
          <svg
            viewBox="0 0 1440 28"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 w-full h-[20%] block">
            <defs>
              <linearGradient
                id="navbar-rim-glow"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%">
                <stop offset="0%" stopColor="#E5DCE8" stopOpacity="0.85" />
                <stop offset="22%" stopColor="#9333EA" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#C084FC" stopOpacity="0.9" />
                <stop offset="78%" stopColor="#9333EA" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#E5DCE8" stopOpacity="0.85" />
              </linearGradient>
            </defs>
            <path
              d="M0,0 Q720,28 1440,0"
              fill="none"
              stroke="url(#navbar-rim-glow)"
              strokeWidth="1.75"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      )}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] h-[80px] sm:h-[88px] lg:h-[94px] gap-3 sm:gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center shrink-0 lg:justify-self-start min-w-0">
            <Link
              href="/"
              onClick={closeMobileMenu}
              className="flex items-center group transition-transform duration-200 hover:scale-[1.02]"
              aria-label={`${siteName} Homepage`}>
              <img
                src={isTransparentTop ? '/images/logo-white.png?v=2' : logoUrl}
                alt={siteName}
                className="h-[66px] sm:h-[76px] lg:h-[84px] w-auto max-w-[250px] sm:max-w-[340px] lg:max-w-[390px] object-contain transition-all duration-300"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.src !== '/images/onenine-logo-dark.png' && !target.src.endsWith('/images/onenine-logo-dark.png')) {
                    target.src = '/images/onenine-logo-dark.png';
                  }
                }}
              />
            </Link>
          </div>

          {/* Desktop Navigation Links */}
          <nav
            className="hidden lg:flex items-center justify-center lg:justify-self-center gap-0.5 xl:gap-1.5 !border-0 transition-all duration-300"
            aria-label="Primary Navigation">
            {/* Services Mega-Menu Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => handleMouseEnter('services')}
              onMouseLeave={handleMouseLeave}>
              <button
                type="button"
                className={`relative inline-flex items-center gap-1.5 px-3 xl:px-3.5 py-2 text-[15.5px] xl:text-[16.5px] font-bold tracking-[0.01em] rounded-full transition-all duration-200 outline-none focus:outline-none focus:ring-0 select-none whitespace-nowrap ${
                  activeDropdown === 'services' ||
                  pathname.startsWith('/services') ||
                  pathname.startsWith('/real-estate') ||
                  pathname.startsWith('/ecommerce') ||
                  pathname.startsWith('/image-clipping') ||
                  pathname.startsWith('/portrait') ||
                  pathname.startsWith('/wedding')
                    ? isTransparentTop
                      ? 'text-white bg-white/15 backdrop-blur-sm after:content-[""] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-5 after:h-0.5 after:rounded-full after:bg-[#D8B4FE]'
                      : 'text-[#331638] bg-[#F7F1F8]'
                    : isTransparentTop
                      ? 'text-white/95 hover:text-white hover:bg-white/10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
                      : 'text-[#1B0B1E] hover:text-[#331638] hover:bg-[#FAF5FB]'
                }`}
                onClick={() =>
                  setActiveDropdown(
                    activeDropdown === 'services' ? null : 'services',
                  )
                }
                aria-expanded={activeDropdown === 'services'}>
                <span>Services</span>
                <i
                  className={`fa-solid fa-chevron-down text-[11px] transition-transform duration-200 ${
                    activeDropdown === 'services'
                      ? 'rotate-180 text-[#331638]'
                      : isTransparentTop
                        ? 'text-white/80'
                        : 'text-[#5C4D61]'
                  }`}
                />
              </button>

              {/* Mega-Flyout Panel */}
              {activeDropdown === 'services' && (
                <div
                  className="absolute top-full -left-24 xl:-left-44 pt-3 w-[min(920px,calc(100vw-2rem))] xl:w-[960px] animate-in fade-in-50 zoom-in-95 duration-150 z-50"
                  onMouseEnter={() => handleMouseEnter('services')}
                  onMouseLeave={handleMouseLeave}>
                  <div
                    className="bg-white rounded-3xl shadow-[0_28px_70px_-15px_rgba(51,22,56,0.28),0_0_0_1px_rgba(51,22,56,0.08)] border border-[#E5DCE8] overflow-hidden"
                    style={{ backgroundColor: '#ffffff' }}>
                    {/* Slim Top Header */}
                    <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5DCE8] bg-white">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-[#331638] text-white flex items-center justify-center text-xs shadow-xs">
                          <i className="fa-solid fa-layer-group" />
                        </div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className="text-sm font-extrabold text-[#1B0B1E] leading-none !mb-0">
                            Professional Photo Editing Services
                          </h3>
                          <span className="hidden sm:inline-block text-[11px] font-medium text-[#5C4D61] bg-[#FAF8FB] px-2.5 py-0.5 rounded-full border border-[#E5DCE8]">
                            12–24h Rush Delivery • Quality Assured
                          </span>
                        </div>
                      </div>
                      <Link
                        href="/services"
                        onClick={() => setActiveDropdown(null)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#331638] hover:text-white bg-[#FAF5FB] hover:bg-[#331638] px-3.5 py-1.5 rounded-full border border-[#E5D4E8] transition-all duration-150 whitespace-nowrap">
                        <span>All Services Hub</span>
                        <i className="fa-solid fa-arrow-right text-[10px]" />
                      </Link>
                    </div>

                    {/* Interactive 2-Panel Body */}
                    <div className="grid grid-cols-12">
                      {/* Left Category Rail */}
                      <div className="col-span-4 bg-[#FAF8FB] border-r border-[#E5DCE8] p-3 space-y-1">
                        <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#6B5B70] px-2.5 py-1.5">
                          Service Categories ({services.length})
                        </div>

                        {services.map((srv) => {
                          const isSelected =
                            activeServiceTab === srv.id ||
                            activeServiceTab === srv.slug;
                          const targetLink =
                            srv.id === 'wedding' ||
                            srv.slug === 'wedding-photo-post-processing'
                              ? '/wedding-photo-post-processing'
                              : srv.slug?.startsWith('/')
                                ? srv.slug
                                : `/${srv.slug || srv.id}`;
                          const subCount = (srv.subServices || []).filter(
                            (sub: any) => typeof sub === 'string' || sub?.isActive !== false,
                          ).length;

                          return (
                            <Link
                              key={srv.id}
                              href={targetLink}
                              onClick={() => setActiveDropdown(null)}
                              onMouseEnter={() => setActiveServiceTab(srv.id)}
                              className={`group industrial-card flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl transition-all duration-150 ${
                                isSelected
                                  ? 'bg-[#331638] text-white shadow-md shadow-[#331638]/20'
                                  : 'text-[#1B0B1E] hover:bg-white hover:shadow-2xs'
                              }`}>
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0 transition-colors ${
                                    isSelected
                                      ? 'bg-white/15 text-[#E9D5FF]'
                                      : 'industrial-icon-socket bg-[#FAF5FB] border border-[#E2DAE6] text-[#331638] group-hover:bg-[#331638] group-hover:border-[#331638] group-hover:text-white'
                                  }`}>
                                  <i
                                    className={`${normalizeFaIcon(
                                      srv.iconClass,
                                      'fa-solid fa-wand-magic-sparkles',
                                    )} ${
                                      isSelected
                                        ? 'text-[#E9D5FF]'
                                        : 'text-[#331638] group-hover:text-white transition-colors'
                                    }`}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <span
                                    className={`text-[12.5px] font-bold block leading-snug truncate ${
                                      isSelected
                                        ? 'text-white'
                                        : 'text-[#1B0B1E] group-hover:text-[#331638]'
                                    }`}>
                                    {srv.name}
                                  </span>
                                  <span
                                    className={`text-[10.5px] block truncate ${
                                      isSelected
                                        ? 'text-[#D7C8DB]'
                                        : 'text-[#6B5B70]'
                                    }`}>
                                    {subCount > 0
                                      ? `${subCount} Specialties`
                                      : srv.tagline || 'Dedicated Page'}
                                  </span>
                                </div>
                              </div>
                              <i
                                className={`fa-solid fa-chevron-right text-[10px] shrink-0 transition-transform ${
                                  isSelected
                                    ? 'text-[#E9D5FF] translate-x-0.5'
                                    : 'text-[#A692AC] opacity-60 group-hover:opacity-100'
                                }`}
                              />
                            </Link>
                          );
                        })}
                      </div>

                      {/* Right Detail Stage (No Inner Scrollbars, Clean Grid) */}
                      <div className="col-span-8 p-5 bg-white flex flex-col justify-between">
                        {(() => {
                          const selectedSrv =
                            services.find(
                              (s) =>
                                s.id === activeServiceTab ||
                                s.slug === activeServiceTab,
                            ) || services[0];
                          if (!selectedSrv) {
                            return (
                              <div className="p-6 text-xs text-slate-400">
                                Loading services from database...
                              </div>
                            );
                          }

                          const targetLink =
                            selectedSrv.id === 'wedding' ||
                            selectedSrv.slug === 'wedding-photo-post-processing'
                              ? '/wedding-photo-post-processing'
                              : selectedSrv.slug?.startsWith('/')
                                ? selectedSrv.slug
                                : `/${selectedSrv.slug || selectedSrv.id}`;
                          const subList = (selectedSrv.subServices || []).filter(
                            (sub: any) => typeof sub === 'string' || sub?.isActive !== false,
                          );
                          const useThreeCols = subList.length > 6;

                          return (
                            <div className="space-y-4">
                              {/* Selected Service Header Card */}
                              <div className="p-4 rounded-2xl bg-[#FAF5FB] border border-[#E5D4E8] flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div className="w-10 h-10 rounded-xl bg-[#331638] text-white flex items-center justify-center text-sm shrink-0 shadow-sm">
                                    <i
                                      className={`${normalizeFaIcon(
                                        selectedSrv.iconClass,
                                        'fa-solid fa-wand-magic-sparkles',
                                      )} text-white`}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap mb-1">
                                      <h4 className="text-sm font-extrabold text-[#1B0B1E] !mb-0">
                                        {selectedSrv.name}
                                      </h4>
                                      {selectedSrv.turnaroundTime && (
                                        <span className="text-[10px] font-bold bg-white text-[#331638] border border-[#DFC7E5] px-2 py-0.5 rounded-full whitespace-nowrap">
                                          {selectedSrv.turnaroundTime}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-[#5C4D61] leading-relaxed line-clamp-2 !mb-0">
                                      {selectedSrv.tagline ||
                                        selectedSrv.shortDesc ||
                                        selectedSrv.fullDesc}
                                    </p>
                                  </div>
                                </div>

                                <Link
                                  href={targetLink}
                                  onClick={() => setActiveDropdown(null)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#331638] hover:bg-[#4A2052] text-white text-[11px] font-bold transition-all shadow-xs whitespace-nowrap shrink-0">
                                  <span>Explore</span>
                                  <i className="fa-solid fa-arrow-right text-[9px]" />
                                </Link>
                              </div>

                              {/* Clean Sub-Services Grid (Zero Scrollbar) */}
                              {subList.length > 0 && (
                                <div>
                                  <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#6B5B70] mb-2 px-1">
                                    Included Specialties
                                  </div>
                                  <div
                                    className={`grid gap-x-2 gap-y-1 ${
                                      useThreeCols
                                        ? 'grid-cols-3'
                                        : 'grid-cols-2'
                                    }`}>
                                    {subList
                                      .slice(0, 15)
                                      .map((sub: any, sIdx: number) => {
                                        const subTitle =
                                          typeof sub === 'string'
                                            ? sub
                                            : sub.name || sub.title;
                                        const rawSubLink =
                                          typeof sub === 'object' && typeof sub.link === 'string' && sub.link
                                            ? sub.link.replace(/\.php$/, '')
                                            : typeof sub === 'object' &&
                                                (sub.slug || sub.id)
                                              ? `${targetLink}/${sub.slug || sub.id}`
                                              : targetLink;
                                        return (
                                          <Link
                                            key={sIdx}
                                            href={rawSubLink}
                                            onClick={() =>
                                              setActiveDropdown(null)
                                            }
                                            className="group/sub text-[12px] text-[#3A2B3F] hover:text-[#331638] hover:bg-[#FAF5FB] flex items-center gap-2 py-1.5 px-2 rounded-lg transition-colors min-w-0">
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#331638]/40 group-hover/sub:bg-[#331638] shrink-0 transition-colors" />
                                            <span className="truncate font-medium">
                                              {subTitle}
                                            </span>
                                          </Link>
                                        );
                                      })}
                                  </div>
                                </div>
                              )}

                              {/* Compact Deliverables Strip */}
                              {selectedSrv.deliverables &&
                                selectedSrv.deliverables.length > 0 && (
                                  <div className="pt-3 border-t border-[#E5DCE8]/80 flex flex-wrap items-center gap-1.5">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B5B70] mr-1">
                                      Formats:
                                    </span>
                                    {selectedSrv.deliverables
                                      .slice(0, 3)
                                      .map((del: string, dIdx: number) => (
                                        <span
                                          key={dIdx}
                                          className="text-[11px] font-medium bg-[#FAF8FB] text-[#5C4D61] px-2.5 py-0.5 rounded-md border border-[#E5DCE8]">
                                          ✓ {del}
                                        </span>
                                      ))}
                                  </div>
                                )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Sleek Dark-Plum Conversion Bar */}
                    <div className="bg-gradient-to-r from-[#1B0B1E] via-[#2A1230] to-[#331638] px-5 py-3 flex items-center justify-between gap-4 border-t border-[#331638]">
                      <div className="flex items-center gap-2.5 text-xs">
                        <span className="flex h-2 w-2 relative shrink-0">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                        </span>
                        <span className="font-bold text-white">
                          Try Before You Commit:
                        </span>
                        <span className="text-[#D7C8DB] hidden sm:inline">
                          Test our speed &amp; quality with up to 5 free trial
                          images.
                        </span>
                      </div>
                      <Link
                        href="/contact-us"
                        onClick={() => setActiveDropdown(null)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#331638] bg-white hover:bg-[#F3E8FF] px-4 py-1.5 rounded-full shadow-sm transition-all duration-150 whitespace-nowrap shrink-0">
                        <span>Claim 5 Free Edits</span>
                        <i className="fa-solid fa-arrow-right text-[10px]" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {filterPricingLinks(
              [
                { href: '/sample-images', label: 'Portfolio' },
                { href: '/about-us', label: 'About Us' },
                { href: '/pricing', label: 'Pricing' },
                { href: '/contact-us', label: 'Contact' },
              ],
              showPricing,
            ).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`relative px-3 xl:px-3.5 py-2 text-[15.5px] xl:text-[16.5px] font-bold tracking-[0.01em] rounded-full transition-all duration-200 whitespace-nowrap outline-none focus:outline-none ${
                  pathname === item.href
                    ? isTransparentTop
                      ? 'text-white bg-white/15 backdrop-blur-sm after:content-[""] after:absolute after:bottom-1 after:left-1/2 after:-translate-x-1/2 after:w-5 after:h-0.5 after:rounded-full after:bg-[#D8B4FE]'
                      : 'text-[#331638] bg-[#F7F1F8]'
                    : isTransparentTop
                      ? 'text-white/95 hover:text-white hover:bg-white/10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
                      : 'text-[#1B0B1E] hover:text-[#331638] hover:bg-[#FAF5FB]'
                }`}>
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden lg:flex items-center justify-end lg:justify-self-end shrink-0">
            <Link
              href="/contact-us"
              className={`group inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-[13px] font-semibold leading-none tracking-wide transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 whitespace-nowrap ${
                isTransparentTop
                  ? 'bg-white/15 hover:bg-white text-white hover:text-[#331638] border border-white/35 backdrop-blur-md shadow-[0_4px_16px_rgba(0,0,0,0.18)]'
                  : 'bg-[#331638] hover:bg-[#4A2052] text-white shadow-md shadow-[#331638]/20 hover:shadow-lg hover:shadow-[#331638]/30'
              }`}>
              <span>Free Trial </span>
              <i className="fa-solid fa-arrow-right text-[10px] transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Mobile Menu Hamburger Button */}
          <div className="flex lg:hidden items-center gap-2">
            <Link
              href="/contact-us"
              className={`inline-flex items-center gap-1 px-3 sm:px-4 py-2 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
                isTransparentTop
                  ? 'bg-white/15 hover:bg-white text-white hover:text-[#331638] border border-white/35 backdrop-blur-md'
                  : 'text-white bg-[#331638] shadow-md shadow-[#331638]/25'
              }`}>
              <span>Free Trial</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors focus:outline-none ${
                isTransparentTop
                  ? 'bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-md'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
              aria-label="Toggle Navigation Menu"
              aria-expanded={isOpen}>
              {isOpen ? (
                <i className="fa-solid fa-xmark text-xl" />
              ) : (
                <i className="fa-solid fa-bars text-xl" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Accordion Menu */}
      {isOpen && (
        <div className="lg:hidden border-t border-slate-200/80 bg-white shadow-2xl animate-in slide-in-from-top-2 duration-200 max-h-[calc(100dvh-82px)] overflow-y-auto overscroll-contain pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
          <div className="px-4 py-5 space-y-4">
            <div className="space-y-1">
              {/* Services Mobile Category */}
              <div className="flex items-center justify-between px-3 py-1">
                <span className="font-bold text-xs uppercase tracking-wider text-[#331638]">
                  Services
                </span>
                <Link
                  href="/services"
                  onClick={closeMobileMenu}
                  className="text-[11px] font-bold text-[#331638] hover:underline">
                  All Services Hub &rarr;
                </Link>
              </div>

              {/* Backend Services Mobile Accordions */}
              {services.map((srv) => {
                const targetLink =
                  srv.id === 'wedding' ||
                  srv.slug === 'wedding-photo-post-processing'
                    ? '/wedding-photo-post-processing'
                    : srv.slug?.startsWith('/')
                      ? srv.slug
                      : `/${srv.slug || srv.id}`;
                const subList = (srv.subServices || []).filter(
                  (sub: any) => typeof sub === 'string' || sub?.isActive !== false,
                );
                const isExpanded = mobileExpandedCat === srv.id;

                return (
                  <div key={srv.id}>
                    <div className="flex items-center justify-between px-3 py-2 rounded-xl font-bold text-slate-900 hover:bg-slate-50">
                      <Link
                        href={targetLink}
                        onClick={closeMobileMenu}
                        className="flex items-center gap-2 text-slate-900 flex-1 min-w-0">
                        <i
                          className={`${
                            srv.iconClass || 'fa-solid fa-wand-magic-sparkles'
                          } text-[#331638] text-sm shrink-0`}
                        />
                        <span className="truncate">{srv.name}</span>
                      </Link>
                      {subList.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setMobileExpandedCat(isExpanded ? null : srv.id)
                          }
                          aria-label={`Toggle ${srv.name} sub-services`}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-100 shrink-0">
                          <i
                            className={`fa-solid fa-chevron-down text-xs transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      )}
                    </div>

                    {isExpanded && subList.length > 0 && (
                      <div className="pl-5 pr-2 py-1.5 space-y-0.5 bg-[#FAF8FB] rounded-xl my-1 border-l-2 border-[#331638]/30">
                        {subList.map((sub: any, sIdx: number) => {
                          const subTitle =
                            typeof sub === 'string'
                              ? sub
                              : sub.name || sub.title;
                          const rawSubLink =
                            typeof sub === 'object' && typeof sub.link === 'string' && sub.link
                              ? sub.link.replace(/\.php$/, '')
                              : typeof sub === 'object' && (sub.slug || sub.id)
                                ? `${targetLink}/${sub.slug || sub.id}`
                                : targetLink;
                          return (
                            <Link
                              key={sIdx}
                              href={rawSubLink}
                              onClick={closeMobileMenu}
                              className="block py-2 px-2 rounded-lg text-[13px] font-medium text-slate-700 hover:text-[#331638] hover:bg-white truncate">
                              {subTitle}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Standard Links */}
            <div className="pt-2 border-t border-slate-100">
              <Link
                href="/sample-images"
                onClick={closeMobileMenu}
                className="flex items-center justify-between px-3 py-2 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                <span>Portfolio</span>
                <i className="fa-solid fa-chevron-right text-xs text-slate-400" />
              </Link>

              {showPricing && (
                <Link
                  href="/pricing"
                  onClick={closeMobileMenu}
                  className="flex items-center justify-between px-3 py-2 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                  <span>Pricing</span>
                  <i className="fa-solid fa-chevron-right text-xs text-slate-400" />
                </Link>
              )}

              <Link
                href="/about-us"
                onClick={closeMobileMenu}
                className="flex items-center justify-between px-3 py-2 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                <span>About Us</span>
                <i className="fa-solid fa-chevron-right text-xs text-slate-400" />
              </Link>

              <Link
                href="/contact-us"
                onClick={closeMobileMenu}
                className="flex items-center justify-between px-3 py-2 rounded-xl font-semibold text-slate-700 hover:bg-slate-50 transition-colors">
                <span>Contact Us</span>
                <i className="fa-solid fa-chevron-right text-xs text-slate-400" />
              </Link>
            </div>

            {/* Mobile Contact & Actions */}
            <div className="pt-4 border-t border-slate-200/80 space-y-2.5">
              <Link
                href="/contact-us"
                onClick={closeMobileMenu}
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-gradient-to-r from-[#331638] via-[#4A2052] to-[#6B3278] text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#331638]/25">
                <span>Start Free Trial &bull; 5 Free Edits</span>
                <i className="fa-solid fa-arrow-right text-xs" />
              </Link>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeMobileMenu}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider">
                <i className="fa-brands fa-whatsapp text-sm" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default SiteNavbar;
