'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ServiceCategory,
  ResourceArticle,
  TestimonialItem,
  GalleryTab,
  PageContent,
  SiteSettingsMap,
} from '@/types/content';
import {
  getAdminServices,
  saveService,
  deleteService,
  reorderServices,
  getResources,
  saveResource,
  deleteResource,
  getTestimonials,
  saveTestimonial,
  deleteTestimonial,
  getAdminGalleryTabs,
  saveGalleryTab,
  deleteGalleryTab,
  reorderGalleryTabs,
  getPages,
  savePageContent,
  getAdminSettings,
  saveSettings,
} from '@/lib/api/content';
import { useAuth } from '@/hooks/useAuth';
import { useSettings } from '@/context/SettingsContext';
import { BrandLoader } from '@/components/ui/BrandLoader';

// Page Editors
import { HomePageEditor } from './pages/HomePageEditor';
import { AboutUsPageEditor } from './pages/AboutUsPageEditor';
import { ServicesPageEditor } from './pages/ServicesPageEditor';
import { PricingPageEditor } from './pages/PricingPageEditor';
import { TurnaroundPageEditor } from './pages/TurnaroundPageEditor';
import { QualityPageEditor } from './pages/QualityPageEditor';
import { GalleryPageEditor } from './pages/GalleryPageEditor';
import { TestimonialsPageEditor } from './pages/TestimonialsPageEditor';
import { ResourcesPageEditor } from './pages/ResourcesPageEditor';
import { BlogPageEditor } from './pages/BlogPageEditor';
import { DropboxPageEditor } from './pages/DropboxPageEditor';
import { ContactUsPageEditor } from './pages/ContactUsPageEditor';
import { SecurityPageEditor } from './pages/SecurityPageEditor';
import { PrivacyPolicyPageEditor } from './pages/PrivacyPolicyPageEditor';
import { BrandingEditor } from './pages/BrandingEditor';
import { FooterEditor } from './pages/FooterEditor';
import { AccountEditor } from './pages/AccountEditor';
import { OverviewDashboard } from './pages/OverviewDashboard';
import { FeaturePagesEditor } from './pages/FeaturePagesEditor';
import { AuditLogsViewer } from './pages/AuditLogsViewer';
import { Viewer360PageEditor } from './pages/Viewer360PageEditor';

export type PageMenuId =
  | 'home'
  | 'about-us'
  | 'services'
  | 'pricing'
  | 'turnaround-time'
  | 'quality'
  | 'sample-images'
  | '360-viewer'
  | 'testimonials'
  | 'resources'
  | 'blog'
  | 'contact-us'
  | 'security'
  | 'privacy-policy'
  | 'features'
  | 'dropbox'
  | 'footer'
  | 'overview'
  | 'logs'
  | 'branding'
  | 'account';

export default function AdminDashboard() {
  const {
    user,
    isAuthenticated,
    isLoading: authLoading,
    login,
    logout,
    updateUser,
  } = useAuth();
  const { getSettingValue } = useSettings();
  const rawSiteLogo = getSettingValue('site_logo', '');
  const headerLogoUrl =
    rawSiteLogo && !/lirisha|camera-logo|SPE-logo/i.test(rawSiteLogo)
      ? rawSiteLogo
      : '/images/onenine-logo-dark.png';
  const rawDarkLogo = getSettingValue('site_footer_logo', '');
  const darkHeaderLogoUrl =
    rawDarkLogo && !/lirisha|camera-logo|SPE-logo/i.test(rawDarkLogo)
      ? rawDarkLogo
      : '/images/logo-white.png';
  const [activeMenu, setActiveMenu] = useState<PageMenuId>('home');
  const [menuSearch, setMenuSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const isAdmin = user?.role === 'admin';
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  // Inline Login form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Content Data
  const [pages, setPages] = useState<PageContent[]>([]);
  const [services, setServices] = useState<ServiceCategory[]>([]);
  const [resources, setResources] = useState<ResourceArticle[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [gallery, setGallery] = useState<GalleryTab[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsMap>({});

  const showToast = (
    message: string,
    type: 'success' | 'error' = 'success',
  ) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAllData = async () => {
    setLoading(true);
    // allSettled: one failing source must not discard the rest, but any
    // failure blocks saving (editors would otherwise overwrite live
    // content with empty/partial state).
    const sources = [
      ['services', getAdminServices(true)],
      ['resources', getResources()],
      ['testimonials', getTestimonials()],
      ['gallery', getAdminGalleryTabs()],
      ['pages', getPages()],
      ['settings', getAdminSettings()],
    ] as const;
    const results = await Promise.allSettled(sources.map(([, promise]) => promise));
    const failed: string[] = [];
    results.forEach((result, i) => {
      if (result.status === 'rejected') {
        failed.push(sources[i][0]);
        return;
      }
      const value = result.value as never;
      switch (sources[i][0]) {
        case 'services': setServices(value || []); break;
        case 'resources': setResources(value || []); break;
        case 'testimonials': setTestimonials(value || []); break;
        case 'gallery': setGallery(value || []); break;
        case 'pages': setPages(value || []); break;
        case 'settings': setSiteSettings(value || {}); break;
      }
    });
    if (failed.length > 0) {
      setLoadError(
        `Could not load ${failed.join(', ')} from the database. ` +
          'Saving is disabled so live content is not overwritten. Please retry.',
      );
      showToast('Failed to load content from database', 'error');
    } else {
      setLoadError(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      loadAllData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, isAdmin]);

  const assertCanSave = () => {
    if (loadError) {
      throw new Error('Content did not load fully. Retry loading before saving.');
    }
  };

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const loggedInUser = await login({ email: loginEmail, password: loginPassword });
      if (loggedInUser?.role !== 'admin') {
        logout();
        setLoginError('This account does not have admin access.');
        return;
      }
      showToast('Signed in as Administrator!');
    } catch (err: any) {
      setLoginError(
        err.message ||
          'Invalid credentials. Please verify your email and password.',
      );
    } finally {
      setLoggingIn(false);
    }
  };

  // Handlers
  const handleSavePageContent = async (page: PageContent) => {
    assertCanSave();
    await savePageContent(page);
    setPages((prev) => {
      const idx = prev.findIndex((p) => p.slug === page.slug);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = page;
        return copy;
      }
      return [...prev, page];
    });
  };

  const handleSaveService = async (service: ServiceCategory) => {
    assertCanSave();
    await saveService(service);
    await loadAllData();
  };

  const handleDeleteService = async (id: string) => {
    assertCanSave();
    await deleteService(id);
    await loadAllData();
  };

  const handleReorderServices = async (
    items: { id: string; displayOrder: number }[],
  ) => {
    assertCanSave();
    const updated = await reorderServices(items);
    if (updated && updated.length > 0) {
      setServices(updated);
    } else {
      await loadAllData();
    }
  };

  const handleSaveResource = async (resource: ResourceArticle) => {
    assertCanSave();
    await saveResource(resource);
    await loadAllData();
  };

  const handleDeleteResource = async (id: string) => {
    assertCanSave();
    await deleteResource(id);
    await loadAllData();
  };

  const handleSaveTestimonial = async (test: TestimonialItem) => {
    assertCanSave();
    await saveTestimonial(test);
    await loadAllData();
  };

  const handleDeleteTestimonial = async (id: string) => {
    assertCanSave();
    await deleteTestimonial(id);
    await loadAllData();
  };

  const handleSaveGalleryTab = async (tab: GalleryTab) => {
    assertCanSave();
    await saveGalleryTab(tab);
    await loadAllData();
  };

  const handleDeleteGalleryTab = async (id: string) => {
    assertCanSave();
    await deleteGalleryTab(id);
    await loadAllData();
  };

  const handleReorderGalleryTabs = async (
    items: { id: string; displayOrder: number }[],
  ) => {
    assertCanSave();
    const updated = await reorderGalleryTabs(items);
    if (updated && updated.length > 0) {
      setGallery(updated);
    } else {
      await loadAllData();
    }
  };

  const handleSaveSettings = async (
    settingsPayload: Record<string, string>,
  ) => {
    assertCanSave();
    await saveSettings(settingsPayload);
    await loadAllData();
  };

  // Navigation Items
  const pageMenuItems = [
    {
      id: 'home',
      label: 'Home Page',
      route: '/',
      icon: 'fa-house',
      badge: '8 Sections',
    },
    {
      id: 'about-us',
      label: 'About Us Page',
      route: '/about-us',
      icon: 'fa-circle-info',
    },
    {
      id: 'services',
      label: 'Services Pages',
      route: '/services',
      icon: 'fa-layer-group',
      badge: `${services.length} Pages`,
    },
    { id: 'pricing', label: 'Pricing Page', route: '/pricing', icon: 'fa-tag' },
    {
      id: 'turnaround-time',
      label: 'Turnaround Time',
      route: '/turnaround-time',
      icon: 'fa-clock',
    },
    {
      id: 'quality',
      label: 'Quality Assurance',
      route: '/quality',
      icon: 'fa-certificate',
    },
    {
      id: 'sample-images',
      label: 'Portfolio & Gallery',
      route: '/sample-images',
      icon: 'fa-images',
      badge: `${gallery.length} Tabs`,
    },
    {
      id: '360-viewer',
      label: '360° Viewer Studio',
      route: 'Any Section',
      icon: 'fa-street-view',
      badge: 'Interactive',
    },
    {
      id: 'dropbox',
      label: 'Dropbox Cloud Studio',
      route: 'Cloud Media',
      icon: 'fa-cloud',
      badge: 'Client Portal',
    },
    {
      id: 'contact-us',
      label: 'Contact Us Page',
      route: '/contact-us',
      icon: 'fa-envelope',
    },
    {
      id: 'security',
      label: 'Security & Compliance',
      route: '/security',
      icon: 'fa-shield-halved',
    },
    {
      id: 'privacy-policy',
      label: 'Privacy Policy',
      route: '/privacy-policy',
      icon: 'fa-scale-balanced',
    },
    {
      id: 'features',
      label: 'Feature & Info Pages',
      route: '/benefits etc.',
      icon: 'fa-file-lines',
      badge: '7 Pages',
    },
    {
      id: 'footer',
      label: 'Footer Settings',
      route: 'Global',
      icon: 'fa-shoe-prints',
    },
  ];

  const systemMenuItems = [
    { id: 'overview', label: 'Dashboard Overview', icon: 'fa-chart-pie' },
    { id: 'logs', label: 'Audit & Activity Logs', icon: 'fa-clock-rotate-left' },
    { id: 'dropbox', label: 'Dropbox Cloud Studio', icon: 'fa-cloud' },
    { id: 'footer', label: 'Global Footer Settings', icon: 'fa-shoe-prints' },
    { id: 'branding', label: 'Website Branding & Logos', icon: 'fa-gear' },
    { id: 'account', label: 'Admin Credentials', icon: 'fa-user-shield' },
  ];

  const filteredPageMenuItems = pageMenuItems.filter(
    (item) =>
      item.label.toLowerCase().includes(menuSearch.toLowerCase()) ||
      item.route.toLowerCase().includes(menuSearch.toLowerCase()),
  );

  // Dynamic Browser Tab Title updating with active page
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!isAuthenticated) {
      document.title = 'Admin Mode | Sign In';
      return;
    }
    const current =
      pageMenuItems.find((p) => p.id === activeMenu) ||
      systemMenuItems.find((s) => s.id === activeMenu);
    const label = current?.label || 'Home Page';
    document.title = `Admin Mode | ${label}`;
  }, [activeMenu, isAuthenticated]);

  // Ensure Favicon points to the brand tab icon
  useEffect(() => {
    if (typeof document !== 'undefined') {
      let link: HTMLLinkElement | null =
        document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.type = 'image/png';
      link.href = '/favicon.png?v=2';
    }
  }, []);

  if (authLoading) {
    return (
      <BrandLoader
        fullScreen
        size="lg"
        message="Verifying Admin Session..."
        subMessage="Validating administrator credentials"
      />
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="admin-scope h-screen h-[100dvh] max-h-screen w-screen max-w-full overflow-hidden bg-gradient-to-br from-[#160819] via-[#26102A] to-[#331638] flex items-center justify-center p-3 sm:p-4 font-sans">
        <div className="admin-container w-full max-w-md bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4 sm:space-y-5 border border-[#E5DCE8]">
          <div className="text-center space-y-2.5">
            <img
              src={headerLogoUrl}
              alt="One Nine"
              className="h-12 sm:h-14 w-auto max-w-[220px] object-contain mx-auto"
              onError={(e) => {
                const target = e.currentTarget;
                if (target.src !== '/images/onenine-logo-dark.png' && !target.src.endsWith('/images/onenine-logo-dark.png')) {
                  target.src = '/images/onenine-logo-dark.png';
                }
              }}
            />
            <h2 className="text-2xl font-black text-slate-900 tracking-tight font-heading">
              Admin Authentication
            </h2>
            <p className="text-xs text-slate-500">
              Sign in with your administrator credentials to access One Nine
              Admin Mode
            </p>
          </div>


          {loginError && (
            <div className="p-3.5 text-xs bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2">
              <i className="fa-solid fa-triangle-exclamation text-red-500"></i>
              <span className="font-medium">{loginError}</span>
            </div>
          )}

          <form onSubmit={handleInlineLogin} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-800 mb-1.5">
                Username / Email Address
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3.5 py-3 border border-[#E5DCE8] rounded-xl bg-white text-[#1B0B1E] font-semibold focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 outline-none transition-all text-xs shadow-sm"
                placeholder="admin@lirisha.com"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3.5 py-3 border border-[#E5DCE8] rounded-xl bg-white text-[#1B0B1E] font-semibold focus:border-[#331638] focus:ring-4 focus:ring-[#331638]/15 outline-none transition-all text-xs shadow-sm"
                placeholder="••••••••"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 bg-gradient-to-r from-[#331638] via-[#4A2052] to-[#6B3278] hover:opacity-95 text-white font-bold rounded-xl text-xs shadow-lg shadow-[#331638]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
              <i
                className={`fa-solid ${loggingIn ? 'fa-spinner fa-spin' : 'fa-arrow-right-to-bracket'}`}></i>
              <span>
                {loggingIn ? 'Signing In...' : 'Sign In to Admin Mode'}
              </span>
            </button>
          </form>

          <div className="text-center pt-2">
            <Link
              href="/"
              className="text-xs font-semibold text-slate-400 hover:text-slate-600 transition-colors">
              ← Return to Public Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="admin-scope h-screen h-[100dvh] w-screen flex items-center justify-center p-4 bg-slate-100 font-sans">
        <div className="w-full max-w-md bg-white rounded-2xl p-6 sm:p-8 shadow-2xl space-y-4 border border-[#E5DCE8] text-center">
          <h2 className="text-xl font-black text-slate-900 font-heading">Admin access required</h2>
          <p className="text-xs text-slate-500">
            You are signed in, but this account does not have administrator access.
          </p>
          <div className="flex items-center justify-center gap-3 text-xs font-bold">
            <Link href="/portal" className="text-[#331638] hover:underline">Go to Client Portal</Link>
            <button type="button" onClick={logout} className="text-red-600 hover:underline">Sign Out</button>
          </div>
        </div>
      </div>
    );
  }

  if (loading && pages.length === 0 && services.length === 0 && !loadError) {
    return (
      <BrandLoader
        fullScreen
        size="lg"
        message="Loading One Nine Studio..."
        // subMessage="Connecting to PostgreSQL database & loading live records"
      />
    );
  }

  const activePageItem = pageMenuItems.find((p) => p.id === activeMenu);
  const activeSystemItem = systemMenuItems.find((s) => s.id === activeMenu);
  const activeItem = activePageItem || activeSystemItem;

  return (
    <div className="admin-scope h-screen h-[100dvh] max-h-screen w-screen max-w-full bg-slate-100 flex flex-col font-sans overflow-hidden">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 text-white transition-all transform animate-bounce ${
            toast.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'
          }`}>
          <i
            className={`fa-solid ${toast.type === 'success' ? 'fa-circle-check' : 'fa-triangle-exclamation'}`}></i>
          <span className="font-semibold text-xs">{toast.message}</span>
        </div>
      )}

      {/* Top Header Bar - Fixed Sleek Height */}
      <header className="bg-[#1B0B1E] text-white shrink-0 z-40 shadow-md border-b border-[#331638]">
        <div className="px-3 sm:px-6 lg:px-8 flex items-center justify-between h-14 sm:h-15">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-xs shrink-0">
              <i
                className={`fa-solid ${mobileMenuOpen ? 'fa-xmark' : 'fa-bars'}`}></i>
            </button>

            {/* Brand Header Logo */}
            <Link href="/" className="flex items-center shrink-0 pr-0.5 sm:pr-1 hover:opacity-90 transition-opacity" title="View Website">
              <img
                src={darkHeaderLogoUrl}
                alt="One Nine"
                className="h-7 sm:h-9 w-auto max-w-[90px] sm:max-w-[130px] object-contain"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.src !== '/images/logo-white.png' && !target.src.endsWith('/images/logo-white.png')) {
                    target.src = '/images/logo-white.png';
                  }
                }}
              />
            </Link>

            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <span className="hidden sm:inline font-extrabold text-sm sm:text-base tracking-wide text-white whitespace-nowrap font-heading">
                Admin Mode
              </span>

              {/* Dynamic Active Page Indicator in Top Bar */}
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="hidden sm:inline text-[#A692AC] font-bold text-xs sm:text-sm">
                  |
                </span>
                <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-lg bg-[#331638] border border-[#D8B4FE]/30 text-[#E9D5FF] font-bold text-[11px] sm:text-xs shadow-sm min-w-0">
                  <i
                    className={`fa-solid ${activeItem?.icon || 'fa-file'} text-[#D8B4FE] text-[11px] shrink-0`}></i>
                  <span className="truncate max-w-[100px] sm:max-w-none text-white">
                    {activeItem?.label || 'Home Page'}
                  </span>
                  {activePageItem?.route && (
                    <span className="hidden md:inline-block font-mono font-normal text-[10px] text-[#E9D5FF] bg-[#160819]/80 px-1.5 py-0.5 rounded border border-[#D8B4FE]/25 shrink-0">
                      {activePageItem.route}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={loadAllData}
              disabled={loading}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-xs font-semibold flex items-center gap-1.5 transition-all text-white border border-white/10 shadow-sm"
              title="Refresh all data from database">
              <i
                className={`fa-solid fa-arrows-rotate text-[#D8B4FE] ${loading ? 'fa-spin' : ''}`}></i>
              <span className="hidden sm:inline">Sync DB</span>
            </button>
            <Link
              href="/"
              target="_blank"
              className="px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:scale-95 text-xs font-semibold flex items-center gap-1.5 text-white transition-all border border-white/10 shadow-sm">
              <i className="fa-solid fa-arrow-up-right-from-square text-[#D8B4FE]"></i>
              <span className="hidden sm:inline">View Site</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Workspace with Left Sidebar & Content */}
      <div className="flex-1 min-h-0 flex w-full relative overflow-hidden">
        {/* Left Sidebar Menu (Page-Wise) */}
        <aside
          style={{ width: '260px', minWidth: '260px', maxWidth: '260px' }}
          className={`admin-sidebar fixed lg:static z-30 h-full bg-[#1B0B1E] text-[#D7C8DB] border-r border-[#331638] flex flex-col shrink-0 transition-all duration-300 ${
            mobileMenuOpen ? 'left-0' : '-left-72 lg:left-0'
          }`}>
          {/* Quick Filter */}
          <div className="p-3 sm:p-3.5 border-b border-[#331638] shrink-0">
            <div className="relative">
              <i className="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-[#A692AC] text-xs"></i>
              <input
                type="text"
                placeholder="Find page..."
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-[#2A1230] border border-[#4A2052] rounded-xl text-xs text-white placeholder-[#A692AC] outline-none focus:border-[#D8B4FE]"
              />
            </div>
          </div>

          {/* Navigation Links Scrollable Area - Zero Scrollbars */}
          <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3 space-y-4 scrollbar-none">
            {/* GROUP 1: WEBSITE PAGES */}
            <div>
              <div className="px-3 mb-2 flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#A692AC]">
                  Website Pages ({filteredPageMenuItems.length})
                </span>
                <span className="text-[9px] bg-[#331638] px-1.5 py-0.5 rounded text-[#D7C8DB] font-mono">
                  Page-Wise
                </span>
              </div>
              <div className="space-y-1">
                {filteredPageMenuItems.map((item) => {
                  const isActive = activeMenu === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveMenu(item.id as PageMenuId);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left ${
                        isActive
                          ? 'bg-gradient-to-r from-[#331638] via-[#4A2052] to-[#6B3278] text-white shadow-lg shadow-black/30 ring-1 ring-[#D8B4FE]/30'
                          : 'hover:bg-[#2A1230] text-[#D7C8DB] hover:text-white'
                      }`}>
                      <div className="flex items-center gap-2.5 truncate">
                        <i
                          className={`fa-solid ${item.icon} w-4 text-center ${isActive ? 'text-[#E9D5FF]' : 'text-[#A692AC]'}`}></i>
                        <span className="truncate">{item.label}</span>
                      </div>
                      <span
                        className={`text-[10px] font-mono font-normal px-1.5 py-0.5 rounded-md ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'text-[#A692AC] bg-[#160819]'
                        }`}>
                        {item.route}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* GROUP 2: GLOBAL & SYSTEM */}
            <div className="border-t border-[#331638] pt-3">
              <div className="px-3 mb-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#A692AC]">
                  Global Configuration
                </span>
              </div>
              <div className="space-y-1">
                {systemMenuItems.map((item) => {
                  const isActive = activeMenu === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveMenu(item.id as PageMenuId);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left ${
                        isActive
                          ? 'bg-gradient-to-r from-[#331638] via-[#4A2052] to-[#6B3278] text-white shadow-lg shadow-black/30 ring-1 ring-[#D8B4FE]/30'
                          : 'hover:bg-[#2A1230] text-[#D7C8DB] hover:text-white'
                      }`}>
                      <i
                        className={`fa-solid ${item.icon} w-4 text-center ${isActive ? 'text-[#E9D5FF]' : 'text-[#A692AC]'}`}></i>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sidebar Footer User Info & Logout */}
          <div className="p-3 border-t border-[#331638] bg-[#240F29] flex items-center justify-between text-xs shrink-0 gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-[34px] h-[34px] rounded-xl bg-gradient-to-tr from-[#331638] via-[#5B2866] to-[#8B3FA0] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-md ring-1 ring-white/15">
                {user?.first_name
                  ? user.first_name.charAt(0).toUpperCase()
                  : user?.email?.charAt(0).toUpperCase() || 'A'}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-white text-xs truncate leading-tight">
                  {user?.first_name || 'Administrator'}
                </p>
                <p className="text-[10px] text-[#C7B3CC] truncate leading-tight mt-0.5">
                  {user?.email || 'admin@lirisha.com'}
                </p>
              </div>
            </div>

            {/* Logout Icon Button (icon only, no name) */}
            <button
              type="button"
              onClick={logout}
              title="Logout"
              aria-label="Logout"
              className="w-8 h-8 rounded-xl bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 hover:border-red-600 flex items-center justify-center transition-all duration-200 shrink-0 group shadow-sm active:scale-95">
              <i className="fa-solid fa-right-from-bracket text-xs group-hover:scale-110 transition-transform"></i>
            </button>
          </div>
        </aside>

        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm lg:hidden"></div>
        )}

        {/* Main Content Area */}
        <main className="admin-container admin-main flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden bg-[#FAF8FB]">
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 sm:p-6 lg:p-8 scrollbar-none">
            <div className="max-w-6xl mx-auto w-full space-y-6 pb-12">
              {loadError && !loading && (
                <div className="p-4 text-xs bg-red-50 border border-red-200 text-red-700 rounded-2xl flex flex-wrap items-center gap-3" role="alert">
                  <i className="fa-solid fa-triangle-exclamation text-red-500"></i>
                  <span className="font-medium flex-1 min-w-[200px]">{loadError}</span>
                  <button
                    type="button"
                    onClick={loadAllData}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700"
                  >
                    Retry loading
                  </button>
                </div>
              )}
              {loading ? (
                <div className="py-20 flex flex-col items-center justify-center">
                  <BrandLoader
                    size="md"
                    message="Fetching live content from PostgreSQL database..."
                    subMessage="Synchronizing content models"
                  />
                </div>
              ) : (
                <fieldset
                  disabled={Boolean(loadError) && !['account', 'overview', 'logs'].includes(activeMenu)}
                  className="min-w-0 border-0 p-0 m-0"
                >
                  {/* PAGE-WISE EDITORS */}
                  {activeMenu === 'home' && (
                    <HomePageEditor
                      page={pages.find((p) => p.slug === 'home')}
                      onSave={handleSavePageContent}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'about-us' && (
                    <AboutUsPageEditor
                      page={pages.find((p) => p.slug === 'about-us')}
                      onSave={handleSavePageContent}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'services' && (
                    <ServicesPageEditor
                      services={services}
                      servicesPage={pages.find((p) => p.slug === 'services')}
                      homePage={pages.find((p) => p.slug === 'home')}
                      onSaveService={handleSaveService}
                      onDeleteService={handleDeleteService}
                      onReorderServices={handleReorderServices}
                      onSavePage={handleSavePageContent}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'pricing' && (
                    <PricingPageEditor
                      page={pages.find((p) => p.slug === 'pricing')}
                      onSave={handleSavePageContent}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'turnaround-time' && (
                    <TurnaroundPageEditor
                      page={pages.find((p) => p.slug === 'turnaround-time')}
                      onSave={handleSavePageContent}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'quality' && (
                    <QualityPageEditor
                      page={pages.find((p) => p.slug === 'quality')}
                      onSave={handleSavePageContent}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'sample-images' && (
                    <GalleryPageEditor
                      galleryTabs={gallery}
                      sampleImagesPage={pages.find((p) => p.slug === 'sample-images')}
                      onSaveTab={handleSaveGalleryTab}
                      onDeleteTab={handleDeleteGalleryTab}
                      onReorderTabs={handleReorderGalleryTabs}
                      onSavePage={handleSavePageContent}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === '360-viewer' && (
                    <Viewer360PageEditor
                      siteSettings={siteSettings}
                      services={services}
                      onSaveSettings={handleSaveSettings}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'testimonials' && (
                    <TestimonialsPageEditor
                      testimonials={testimonials}
                      onSaveTestimonial={handleSaveTestimonial}
                      onDeleteTestimonial={handleDeleteTestimonial}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'resources' && (
                    <ResourcesPageEditor
                      resources={resources}
                      onSaveResource={handleSaveResource}
                      onDeleteResource={handleDeleteResource}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'blog' && (
                    <BlogPageEditor
                      resources={resources}
                      onSaveResource={handleSaveResource}
                      onDeleteResource={handleDeleteResource}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'dropbox' && (
                    <DropboxPageEditor
                      siteSettings={siteSettings}
                      onSaveSettings={handleSaveSettings}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'contact-us' && (
                    <ContactUsPageEditor
                      page={pages.find((p) => p.slug === 'contact-us')}
                      siteSettings={siteSettings}
                      onSave={handleSavePageContent}
                      onSaveSettings={handleSaveSettings}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'security' && (
                    <SecurityPageEditor
                      page={pages.find((p) => p.slug === 'security')}
                      onSave={handleSavePageContent}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'privacy-policy' && (
                    <PrivacyPolicyPageEditor
                      page={pages.find((p) => p.slug === 'privacy-policy')}
                      onSave={handleSavePageContent}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'features' && (
                    <FeaturePagesEditor
                      pages={pages}
                      onSave={handleSavePageContent}
                      showToast={showToast}
                    />
                  )}

                  {/* SYSTEM EDITORS */}
                  {activeMenu === 'overview' && (
                    <OverviewDashboard
                      pages={pages}
                      services={services}
                      resources={resources}
                      testimonials={testimonials}
                      gallery={gallery}
                      onSelectMenu={(menuId) =>
                        setActiveMenu(menuId as PageMenuId)
                      }
                    />
                  )}

                  {activeMenu === 'logs' && (
                    <AuditLogsViewer showToast={showToast} />
                  )}

                  {activeMenu === 'footer' && (
                    <FooterEditor
                      siteSettings={siteSettings}
                      onSaveSettings={handleSaveSettings}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'branding' && (
                    <BrandingEditor
                      siteSettings={siteSettings}
                      onSaveSettings={handleSaveSettings}
                      showToast={showToast}
                    />
                  )}

                  {activeMenu === 'account' && (
                    <AccountEditor
                      user={user}
                      onUpdateUser={updateUser}
                      showToast={showToast}
                    />
                  )}
                </fieldset>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
