'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSettings } from '@/context/SettingsContext';
import { COMPANY_FACTS } from '@/constants/companyFacts';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

interface FooterLocation {
  id: string;
  title: string;
  address: string;
}

interface FooterLinkItem {
  id: string;
  label: string;
  url: string;
}

const defaultQuickLinks: FooterLinkItem[] = [
  { id: 'ql-1', label: 'All Services', url: '/services' },
  { id: 'ql-2', label: 'Real Estate Photo Editing', url: '/real-estate' },
  { id: 'ql-3', label: '360 Virtual Staging', url: '/real-estate/360-virtual-staging' },
  { id: 'ql-4', label: 'Sample Portfolio', url: '/sample-images' },
  { id: 'ql-5', label: 'About Our Studio', url: '/about-us' },
  { id: 'ql-6', label: 'Pricing & Packages', url: '/pricing' },
  { id: 'ql-7', label: 'Contact Us', url: '/contact-us' },
  { id: 'ql-8', label: 'Client & Admin Portal', url: '/login' },
];

const defaultFeatureLinks: FooterLinkItem[] = [
  { id: 'fl-1', label: 'Data Security & NDA', url: '/security' },
  { id: 'fl-2', label: 'Quality Guarantee', url: '/quality' },
  { id: 'fl-3', label: 'Pricing & Packages', url: '/pricing' },
  { id: 'fl-4', label: '360 Virtual Staging', url: '/real-estate/360-virtual-staging' },
];

const EXCLUDED_FOOTER_URLS = new Set([
  '/blog',
  '/sitemap',
  '/sitemap.php',
  '/case-study',
  '/resources',
  '/benefits',
  '/benefits.php',
  '/turnaround-time',
  '/turnaround-time.php',
  '/compliant-software',
  '/compliant-software.php',
  '/adobe-specialized-artists',
  '/adobe-specialized-artists.php',
  '/articles',
  '/articles.php',
  '/accessories',
  '/accessories.php',
  '/testimonials',
  '/testimonials.php',
  '/privacy-policy',
  '/privacy-policy.php',
  '/glossary',
  '/glossary.php',
  '/247-coverage',
  '/247-coverage.php',
]);

const EXCLUDED_FOOTER_LABELS = new Set([
  'blog',
  'sitemap',
  'case studies',
  'resources',
  'benefits',
  'quick delivery',
  '12h rush turnaround',
  'outsource benefits',
  '100% compliance software',
  'compliant software',
  'adobe specialized artists',
  'adobe-certified artists',
  'resource articles',
  'articles',
  'accessories',
  'testimonials',
  'privacy policy',
  'glossary',
  'photo terminology glossary',
  '24/7 coverage',
  '24/7 global production',
]);

function filterFooterLinks(items: FooterLinkItem[]): FooterLinkItem[] {
  return items.filter((item) => {
    const cleanUrl = (item.url || '').trim().toLowerCase().replace(/\/+$/, '');
    const cleanLabel = (item.label || '').trim().toLowerCase();
    return !EXCLUDED_FOOTER_URLS.has(cleanUrl) && !EXCLUDED_FOOTER_LABELS.has(cleanLabel);
  });
}

export const SiteFooter: React.FC = () => {
  const { settings, getSettingValue } = useSettings();
  const currentYear = new Date().getFullYear();
  const [copied, setCopied] = useState(false);

  const siteName = getSettingValue('site_name', COMPANY_FACTS.brandName);
  const rawFooterLogo = getSettingValue(
    'site_footer_logo',
    getSettingValue('site_logo', ''),
  );
  const footerLogo =
    rawFooterLogo && !/lirisha|camera-logo|SPE-logo/i.test(rawFooterLogo)
      ? rawFooterLogo
      : '/images/logo-white.png';
  const brandDesc = getSettingValue(
    'footer_brand_desc',
    `${siteName} is a global outsourced image editing studio with ${COMPANY_FACTS.metrics.teamSize} dedicated photo artists, delivering ${COMPANY_FACTS.turnaround.standardCompact} turnaround, multi-stage QA consistency, and pixel-level accuracy for top commercial photographers and e-commerce brands.`,
  );

  // Dynamic Locations parsing
  const locationsJson = getSettingValue('footer_locations_json', '');
  let locations: FooterLocation[] = [];

  if (locationsJson) {
    try {
      const parsed = JSON.parse(locationsJson);
      if (Array.isArray(parsed)) {
        locations = parsed;
      }
    } catch {
      locations = [];
    }
  }

  if (!locationsJson) {
    const locs: FooterLocation[] = [];
    const usaAddr = getSettingValue('footer_address_usa', '116 Village Blvd, Suite 220, Princeton, NJ 08540');
    const usaTitle = getSettingValue('footer_address_usa_title', 'United States');
    if (usaAddr) locs.push({ id: 'loc-usa', title: usaTitle, address: usaAddr });

    const indiaAddr = getSettingValue('footer_address_india', 'No.6, Banaswadi Main Road, Dodda Banaswadi, Bangalore - 560 043');
    const indiaTitle = getSettingValue('footer_address_india_title', 'India');
    if (indiaAddr) locs.push({ id: 'loc-india', title: indiaTitle, address: indiaAddr });

    const philAddr = getSettingValue('footer_address_philippines', 'Aeon Towers, J.P. Laurel Avenue, Bajada, Davao 8000');
    const philTitle = getSettingValue('footer_address_philippines_title', 'Philippines');
    if (philAddr) locs.push({ id: 'loc-phil', title: philTitle, address: philAddr });

    locations = locs;
  }

  // Dynamic Navigation Links
  const quickLinksJson = getSettingValue('footer_quick_links_json', '');
  let quickLinks: FooterLinkItem[] = defaultQuickLinks;
  if (quickLinksJson) {
    try {
      const parsed = JSON.parse(quickLinksJson);
      if (Array.isArray(parsed) && parsed.length > 0) quickLinks = filterFooterLinks(parsed);
    } catch {}
  }

  const featureLinksJson = getSettingValue('footer_feature_links_json', '');
  let featureLinks: FooterLinkItem[] = defaultFeatureLinks;
  if (featureLinksJson) {
    try {
      const parsed = JSON.parse(featureLinksJson);
      if (Array.isArray(parsed) && parsed.length > 0) featureLinks = filterFooterLinks(parsed);
    } catch {}
  }

  const contactEmail = getSettingValue('contact_email', COMPANY_FACTS.contact.email);
  const contactPhone = getSettingValue('contact_phone', COMPANY_FACTS.contact.phone);
  const whatsappUrl = buildWhatsAppUrl(
    "Hi One Nine team, I have a question about your photo editing services.",
    getSettingValue('contact_whatsapp', COMPANY_FACTS.contact.whatsappNumber)
  );

  const copyrightText = getSettingValue(
    'footer_copyright',
    `© ${currentYear} ${siteName}. All Rights Reserved.`,
  );

  const rawFbLink = settings.footer_social_facebook?.value ?? '';
  const rawInstagramLink = settings.footer_social_instagram?.value ?? '';
  const rawTwitterLink = settings.footer_social_twitter?.value ?? '';
  const rawLinkedinLink = settings.footer_social_linkedin?.value ?? '';
  const rawPinterestLink = settings.footer_social_pinterest?.value ?? '';

  const normalizeSocialUrl = (raw?: string): string | null => {
    const trimmed = (raw || '').trim();
    if (!trimmed || trimmed === '#') return null;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return null;
    return `https://${trimmed.replace(/^\/+/, '')}`;
  };

  const socialItems = [
    { key: 'facebook', url: normalizeSocialUrl(rawFbLink), label: 'Facebook', icon: 'fa-brands fa-facebook-f' },
    { key: 'instagram', url: normalizeSocialUrl(rawInstagramLink), label: 'Instagram', icon: 'fa-brands fa-instagram' },
    { key: 'twitter', url: normalizeSocialUrl(rawTwitterLink), label: 'X Twitter', icon: 'fa-brands fa-x-twitter' },
    { key: 'linkedin', url: normalizeSocialUrl(rawLinkedinLink), label: 'LinkedIn', icon: 'fa-brands fa-linkedin-in' },
    { key: 'pinterest', url: normalizeSocialUrl(rawPinterestLink), label: 'Pinterest', icon: 'fa-brands fa-pinterest-p' },
  ].filter((item): item is { key: string; url: string; label: string; icon: string } => Boolean(item.url));

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(contactEmail).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      });
    }
  };

  return (
    <footer className="bg-[#0F0E13] text-slate-300 border-t-4 border-[#331638] pt-12 sm:pt-16 pb-10 sm:pb-12 relative overflow-hidden">
      {/* Subtle bottom plum accent */}
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-[#331638]/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Brand Banner Top */}
        <div className="flex flex-col md:flex-row items-center justify-between pb-8 mb-8 sm:pb-12 sm:mb-12 border-b border-white/10 gap-5 sm:gap-6 reveal">
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <Link href="/" className="inline-block transition-transform hover:scale-105">
              <img
                src={footerLogo || '/images/logo-white.png'}
                alt={`${siteName} Footer Logo`}
                className="h-[66px] sm:h-[76px] lg:h-[84px] w-auto max-w-[250px] sm:max-w-[340px] lg:max-w-[390px] object-contain shrink-0"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (
                    target.src !== '/images/logo-white.png' &&
                    !target.src.endsWith('/images/logo-white.png')
                  ) {
                    target.src = '/images/logo-white.png';
                  }
                }}
              />
            </Link>
            <span className="hidden sm:inline-block h-8 sm:h-10 w-px bg-white/15" />
            <p className="text-sm sm:text-base text-[#C7B3CC] max-w-xl leading-relaxed mb-0">
              {brandDesc}
            </p>
          </div>

          <div className="w-full sm:w-auto flex items-center gap-3 shrink-0">
            <Link
              href="/contact-us"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider text-white bg-[#331638] hover:bg-[#4A2052] border border-white/15 shadow-md shadow-black/25 transition-all hover:-translate-y-0.5 active:translate-y-0"
            >
              <span>Get Free Trial</span>
              <i className="fa-solid fa-arrow-right text-[10px]" />
            </Link>
          </div>
        </div>

        {/* 4-Column Navigation Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-white/10 reveal-group">
          {/* Col 1: Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D8B4FE]" />
              <span>Studio Navigation</span>
            </h4>
            <ul className="space-y-2.5 text-xs">
              {quickLinks.slice(0, 8).map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.url}
                    className="text-[#C7B3CC] hover:text-white transition-colors inline-block"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 2: Features & Compliance */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C084FC]" />
              <span>Features &amp; Trust</span>
            </h4>
            <ul className="space-y-2.5 text-xs">
              {featureLinks.slice(0, 8).map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.url}
                    className="text-[#C7B3CC] hover:text-white transition-colors inline-block"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Studio Headquarters */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E9D5FF]" />
              <span>Studio Headquarters</span>
            </h4>
            <div className="space-y-3.5 text-xs">
              {locations.length === 0 ? (
                <div className="text-slate-500 text-xs">No address locations specified.</div>
              ) : (
                locations.map((loc) => (
                  <div key={loc.id} className="text-xs">
                    <div className="font-bold text-xs text-white mb-1 flex items-center gap-1.5">
                      <i className="fa-solid fa-location-dot text-[#D8B4FE] text-[11px]" />
                      <span>{loc.title}</span>
                    </div>
                    <div className="text-xs text-[#C7B3CC] leading-relaxed pl-4">
                      {loc.address}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Col 4: Quick Contact Channels */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Direct Concierge</span>
            </h4>
            <div className="space-y-3.5 text-xs">
              {/* Email */}
              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#D8B4FE]/40 transition-colors">
                <span className="text-[10px] uppercase font-bold text-[#C7B3CC] block mb-0.5">
                  Direct Email
                </span>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="text-white hover:text-[#E9D5FF] font-semibold flex items-center gap-2 text-left break-all"
                >
                  <span>{contactEmail}</span>
                  <i
                    className={`far ${
                      copied ? 'fa-check-circle text-emerald-400' : 'fa-copy text-[#C7B3CC]'
                    } text-xs`}
                  />
                </button>
              </div>

              {/* Phone */}
              {contactPhone && (
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#D8B4FE]/40 transition-colors">
                  <span className="text-[10px] uppercase font-bold text-[#C7B3CC] block mb-0.5">
                    Toll-Free Phone
                  </span>
                  <a
                    href={`tel:${contactPhone.replace(/[^0-9+]/g, '')}`}
                    className="text-white hover:text-[#E9D5FF] font-semibold block"
                  >
                    {contactPhone}
                  </a>
                </div>
              )}

              {/* WhatsApp Quick Chat */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 hover:bg-emerald-500/25 text-emerald-200 hover:text-white font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <i className="fa-brands fa-whatsapp text-emerald-400 text-sm" />
                <span>WhatsApp Direct Chat</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Socials */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A692AC]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-center sm:text-left">
            <span>{copyrightText}</span>
            <span className="opacity-30">|</span>
            <span>
              Built by{' '}
              <a
                href="https://www.orynez.com/contact"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:text-[#E9D5FF] font-semibold transition-colors underline decoration-dotted"
              >
                orynez
              </a>
            </span>
            <span className="opacity-30">|</span>
            <Link
              href="/login"
              className="text-[#C7B3CC] hover:text-white transition-colors underline decoration-dotted inline-flex items-center gap-1"
            >
              <i className="fa-solid fa-arrow-right-to-bracket text-[10px]" />
              <span>Portal Sign In</span>
            </Link>
          </div>

          {socialItems.length > 0 && (
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] text-[#A692AC] mr-1">Social:</span>
              {socialItems.map((item) => (
                <a
                  key={item.key}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-white/5 hover:bg-[#331638] hover:text-white flex items-center justify-center text-[#C7B3CC] transition-all hover:scale-110"
                  aria-label={item.label}
                  title={item.label}
                >
                  <i className={`${item.icon} text-xs`} />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
