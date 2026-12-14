'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getPageContent } from '@/lib/api/content';
import { PageContent } from '@/types/content';
import { useSettings } from '@/context/SettingsContext';
import { PageCTA } from './PageCTA';
import { FAQSection } from './FAQSection';
import { InnerPageHero } from './InnerPageHero';
import { normalizeFaIcon } from '@/lib/icons';
import { submitContactInquiry } from '@/lib/api/contact';
import { validateContactImageFile } from '@/lib/cloudinary/client';
import { COMPANY_FACTS } from '@/constants/companyFacts';

interface ContactUsContentProps {
  initialPage?: PageContent | null;
}

interface ContactLocation {
  id: string;
  title: string;
  address: string;
  countryCode?: string;
  phone?: string;
}

const defaultContactLocations: ContactLocation[] = [
  COMPANY_FACTS.contact.headquarters,
];

export const ContactUsContent: React.FC<ContactUsContentProps> = ({
  initialPage,
}) => {
  const { getSettingValue } = useSettings();
  const [pageData, setPageData] = useState<PageContent | null>(
    initialPage || null,
  );

  const [formData, setFormData] = useState({
    firstName: '',
    email: '',
    phone: '',
    service: 'Real Estate HDR',
    description: '',
    consentSms: true,
  });

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch page data dynamically if not provided initially and listen for CMS updates
  useEffect(() => {
    let isMounted = true;
    const syncPage = () => {
      getPageContent('contact-us')
        .then((data) => {
          if (isMounted && data) {
            setPageData(data);
          }
        })
        .catch((err) => {
          console.warn('Could not load dynamic contact-us page content:', err);
        });
    };

    if (!initialPage) {
      syncPage();
    }

    const handleCmsUpdate = (e: any) => {
      if (!e.detail || e.detail.type === 'pages' || e.detail.scope === 'pages') {
        syncPage();
      }
    };
    window.addEventListener('lirisha_cms_update', handleCmsUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('lirisha_cms_update', handleCmsUpdate);
    };
  }, [initialPage]);

  // Extract dynamic values
  const heroBadge =
    pageData?.hero?.badge || '24/7 Global Post-Production Support';
  const heroIcon = pageData?.hero?.icon || 'fa-solid fa-headset';
  const heroTitle = pageData?.hero?.title || 'Get in Touch with Our Artists';
  const heroTagline =
    pageData?.hero?.tagline ||
    'Whether you need high-volume ecommerce clipping, fine-art portrait retouching, or real estate HDR processing, our 24/7 production shifts are ready to deliver.';

  const contactSection = pageData?.sections?.find(
    (s: any) => s.type === 'contact_info',
  );

  const quoteSection = pageData?.sections?.find(
    (s: any) => s.type === 'quote_form' || s.type === 'inquiry_form',
  );
  const securitySection = pageData?.sections?.find(
    (s: any) => s.type === 'security_card',
  );
  const faqSection = pageData?.sections?.find(
    (s: any) => s.type === 'contact_faqs',
  );
  const quoteBadge = quoteSection?.badge || 'Direct Inquiry Form';
  const quoteIcon = quoteSection?.icon || 'fa-regular fa-paper-plane';
  const quoteTitle =
    quoteSection?.title ||
    quoteSection?.heading ||
    'Request a Custom Quote or Free Trial';
  const quoteSubtitle =
    quoteSection?.subtitle ||
    quoteSection?.description ||
    'Tell us about your project volume, styling expectations, or submit sample photos for instant evaluation.';
  const quoteButtonText =
    quoteSection?.buttonText || 'Submit Request & Get Free Quote';
  const quoteSuccessTitle =
    quoteSection?.successTitle || 'Inquiry Received Successfully!';
  const quoteSuccessMessage =
    quoteSection?.successMessage ||
    'Thank you for contacting One Nine. A dedicated account manager and senior retouching supervisor will review your project and get back to you within one business day.';

  const phone =
    contactSection?.phone || getSettingValue('contact_phone', COMPANY_FACTS.contact.phone);

  const email =
    contactSection?.email ||
    getSettingValue('contact_email', COMPANY_FACTS.contact.email);

  const mapEmbedUrl =
    contactSection?.mapEmbedUrl ||
    'https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d15549.385111286761!2d77.661375!3d13.013607!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae114392e8f37f%3A0x8f482cafd65ddd13!2sSmart%20Photo%20Edits!5e0!3m2!1sen!2sin!4v1711539891005!5m2!1sen!2sin';

  // Parse dynamic locations
  let locations: ContactLocation[] = defaultContactLocations;
  if (
    contactSection?.locations &&
    Array.isArray(contactSection.locations) &&
    contactSection.locations.length > 0
  ) {
    locations = contactSection.locations;
  } else {
    const footerLocsJson = getSettingValue('footer_locations_json', '');
    if (footerLocsJson) {
      try {
        const parsed = JSON.parse(footerLocsJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          locations = parsed;
        }
      } catch {
        // use default
      }
    }
  }

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.preventDefault();
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(email).then(() => {
        setCopyToast('Email copied to clipboard!');
        setTimeout(() => setCopyToast(null), 3000);
      });
    } else {
      setCopyToast(`Email: ${email}`);
      setTimeout(() => setCopyToast(null), 3000);
    }
  };

  const handleChatClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const livechatBtn = document.querySelector(
      '#chat-widget-container',
    ) as HTMLElement;
    if (livechatBtn) {
      livechatBtn.click();
    } else {
      setCopyToast(`24/7 studio concierge active — call ${phone} or use the form below.`);
      setTimeout(() => setCopyToast(null), 3500);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      for (const file of filesArray) {
        const err = validateContactImageFile(file);
        if (err) {
          setErrors((prev) => ({ ...prev, files: err }));
          setSelectedFiles([]);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
          return;
        }
      }
      setErrors((prev) => {
        const next = { ...prev };
        delete next.files;
        return next;
      });
      setSelectedFiles(filesArray);
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.firstName.trim()) {
      errs.firstName = 'Full Name is required';
    }
    if (!formData.email.trim()) {
      errs.email = 'Work Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = 'Please enter a valid work email address';
    }
    if (!formData.phone.trim()) {
      errs.phone = 'Phone number is required';
    }
    if (!formData.description.trim()) {
      errs.description = 'Please share details about your editing requirements';
    }
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const result = await submitContactInquiry({
        fullName: formData.firstName,
        email: formData.email,
        phone: formData.phone,
        service: formData.service,
        description: formData.description,
        consentSms: formData.consentSms,
        source: 'Contact Us Page',
        files: selectedFiles,
      });

      setSubmissionId(result.submissionId || null);
      setIsSubmitted(true);
      setFormData({
        firstName: '',
        email: '',
        phone: '',
        service: 'Real Estate HDR',
        description: '',
        consentSms: true,
      });
      setSelectedFiles([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Failed to submit your request. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const hubsTitle = contactSection?.hubsTitle || 'Global Production Hubs';
  const hubsSubtitle = contactSection?.hubsSubtitle || 'Seamless round-the-clock operations';
  const hubsIcon = contactSection?.hubsIcon || 'fa-solid fa-earth-americas';

  const securityTitle = securitySection?.title || 'Client Asset & Data Security';
  const securityIcon = normalizeFaIcon(securitySection?.icon, 'fa-solid fa-shield-halved');
  const securityItems: { label: string; text: string; icon?: string }[] =
    securitySection?.items && Array.isArray(securitySection.items) && securitySection.items.length > 0
      ? securitySection.items
      : [
          { label: '100% Bilateral NDA:', text: 'All media is covered by legally binding confidentiality agreements.', icon: 'fa-solid fa-circle-check' },
          { label: '256-Bit SSL Transfer:', text: 'Secure FTP, encrypted cloud pipelines, and automatic file archiving.', icon: 'fa-solid fa-circle-check' },
          { label: '3-Stage Peer QA:', text: 'Strict 3-stage peer review guarantees zero defect delivery.', icon: 'fa-solid fa-circle-check' },
        ];

  const faqBadge = faqSection?.badge || 'Clear & Transparent';
  const faqTitle = faqSection?.title || 'Frequently Asked Questions';
  const faqSubtitle =
    faqSection?.subtitle ||
    'Everything you need to know about starting your first project or free trial.';

  const defaultContactFaqs = [
    {
      q: 'How soon will I receive a quote or trial edit?',
      a: `Our account management team replies to all inquiries within 1 to 2 business hours. Free trial edits (up to ${COMPANY_FACTS.samplePolicy.freeImageCount} images) are processed and delivered within ${COMPANY_FACTS.turnaround.standard}.`,
    },
    {
      q: 'How do we transfer large batches of RAW files?',
      a: 'You can securely upload files via Dropbox, Google Drive, WeTransfer, or our high-speed encrypted SFTP servers. We provide dedicated credentials upon request.',
    },
    {
      q: 'Is there any obligation when requesting a sample edit?',
      a: 'None whatsoever. Our pilot tests are 100% free with zero commitments, allowing you to verify our quality, color fidelity, and turnaround before onboarding.',
    },
    {
      q: 'Do you sign Non-Disclosure Agreements (NDAs)?',
      a: 'Yes. Every client engagement is backed by legally binding bilateral NDAs. Your raw images, product prototypes, and client assets remain strictly confidential.',
    },
  ];

  const contactFaqs: { q: string; a: string }[] =
    faqSection?.items && Array.isArray(faqSection.items) && faqSection.items.length > 0
      ? faqSection.items
      : defaultContactFaqs;

  return (
    <div className="contact-page-inner bg-[#FAF8FB]">
      {/* Toast Notification */}
      {copyToast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 bg-[#160819] text-white px-4 sm:px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 text-xs sm:text-sm font-semibold border-l-4 border-[#331638] animate-bounce">
          <i className="fa-solid fa-circle-check text-[#D8B4FE] text-lg shrink-0"></i>
          <span className="break-words">{copyToast}</span>
        </div>
      )}

      {/* 1. COMPACT INDUSTRIAL HERO BANNER */}
      <InnerPageHero
        breadcrumbCurrent="Contact Us"
        badge={heroBadge}
        badgeIcon={heroIcon || 'fa-solid fa-headset'}
        title={heroTitle}
        description={heroTagline}
        actions={
          <>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold backdrop-blur-md transition-all cursor-pointer max-w-full"
            >
              <i className="fa-regular fa-envelope text-[#D8B4FE] shrink-0" />
              <span className="truncate">{email}</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/15 text-[#E9D5FF] shrink-0">
                Copy
              </span>
            </button>

            <a
              href={`tel:${phone.replace(/[^0-9+]/g, '')}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold backdrop-blur-md transition-all"
            >
              <i className="fa-solid fa-phone text-[#D8B4FE]" />
              <span>{phone}</span>
            </a>

            <button
              type="button"
              onClick={handleChatClick}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF5FB] text-[#331638] text-xs font-bold uppercase tracking-wider shadow-md transition-all cursor-pointer"
            >
              <i className="fa-regular fa-comment-dots" />
              <span>Live Concierge</span>
            </button>
          </>
        }
      />

      {/* 2. MAIN FORM & LOCATION SHOWCASE (ALIGNED EQUAL-HEIGHT COLUMNS) */}
      <section className="py-10 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 lg:gap-8 items-stretch">
            {/* LEFT COLUMN: THE FORM (7 COLS) */}
            <div className="lg:col-span-7 flex">
              <div className="w-full bg-white rounded-2xl border border-[#E2DAE6] shadow-[0_18px_50px_-20px_rgba(27,11,30,0.12)] overflow-hidden flex flex-col">
                {/* Industrial Card Top Header Strip */}
                <div className="bg-[#1B0B1E] text-white px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#331638]">
                  <span className="font-mono text-[10.5px] sm:text-[11px] font-bold uppercase tracking-widest text-[#E9D5FF]">
                    {quoteBadge} // INTAKE
                  </span>
                  <span className="font-mono text-[10px] font-bold text-emerald-400 flex items-center gap-1.5 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    RESPONSE &lt; 2H
                  </span>
                </div>

                <div className="p-4 sm:p-8 flex-1 flex flex-col justify-between">
                  <div className="mb-6">
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B0B1E] tracking-tight mb-1.5">
                      {quoteTitle}
                    </h2>
                    <p className="text-sm text-[#5C4D61] leading-relaxed mb-0">
                      {quoteSubtitle}
                    </p>
                  </div>

                  {isSubmitted ? (
                    <div className="my-auto p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-3xl mb-4">
                        <i className="fa-solid fa-circle-check"></i>
                      </div>
                      <h3 className="font-display text-2xl font-bold text-emerald-900 mb-2">
                        {quoteSuccessTitle}
                      </h3>
                      <p className="text-sm text-emerald-800 max-w-md mx-auto mb-6">
                        {quoteSuccessMessage}
                      </p>
                      {submissionId && (
                        <p className="font-mono text-xs text-emerald-700 bg-emerald-100/80 inline-block px-3 py-1 rounded-lg mb-6">
                          Reference ID: {submissionId}
                        </p>
                      )}
                      <div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsSubmitted(false);
                          setSubmissionId(null);
                        }}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition shadow-md">
                        Send Another Request
                      </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSubmit}
                      noValidate
                      className="space-y-5 flex-1 flex flex-col justify-between">
                      <div className="space-y-4">
                        {/* Full Name */}
                        <div>
                          <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                            Full Name <span className="text-rose-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 w-10 flex items-center justify-center pointer-events-none text-[#7E6E85]">
                              <i className="fa-regular fa-user text-sm"></i>
                            </span>
                            <input
                              type="text"
                              value={formData.firstName}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  firstName: e.target.value,
                                })
                              }
                              placeholder="e.g. Sarah Jenkins"
                              className={`w-full h-11 pl-10 pr-4 bg-[#FAF8FB] focus:bg-white text-[#1B0B1E] text-sm font-medium border rounded-xl outline-none transition-all ${
                                errors.firstName
                                  ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
                                  : 'border-[#E2DAE6] focus:border-[#331638] focus:ring-2 focus:ring-[#331638]/15'
                              }`}
                            />
                          </div>
                          {errors.firstName && (
                            <p className="text-xs text-rose-500 mt-1 font-medium flex items-center gap-1">
                              <i className="fa-solid fa-circle-exclamation"></i>
                              <span>{errors.firstName}</span>
                            </p>
                          )}
                        </div>

                        {/* Email and Phone Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Work Email */}
                          <div>
                            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                              Work Email <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 w-10 flex items-center justify-center pointer-events-none text-[#7E6E85]">
                                <i className="fa-regular fa-envelope text-sm"></i>
                              </span>
                              <input
                                type="email"
                                value={formData.email}
                                onChange={(e) =>
                                  setFormData({
                                    ...formData,
                                    email: e.target.value,
                                  })
                                }
                                placeholder="sarah@company.com"
                                className={`w-full h-11 pl-10 pr-4 bg-[#FAF8FB] focus:bg-white text-[#1B0B1E] text-sm font-medium border rounded-xl outline-none transition-all ${
                                  errors.email
                                    ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
                                    : 'border-[#E2DAE6] focus:border-[#331638] focus:ring-2 focus:ring-[#331638]/15'
                                }`}
                              />
                            </div>
                            {errors.email && (
                              <p className="text-xs text-rose-500 mt-1 font-medium flex items-center gap-1">
                                <i className="fa-solid fa-circle-exclamation"></i>
                                <span>{errors.email}</span>
                              </p>
                            )}
                          </div>

                          {/* Phone Number */}
                          <div>
                            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                              Phone Number <span className="text-rose-500">*</span>
                            </label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 w-10 flex items-center justify-center pointer-events-none text-[#7E6E85]">
                                <i className="fa-solid fa-phone text-sm"></i>
                              </span>
                              <input
                                type="tel"
                                value={formData.phone}
                                onChange={(e) =>
                                  setFormData({
                                    ...formData,
                                    phone: e.target.value,
                                  })
                                }
                                placeholder="+1 (555) 000-0000"
                                className={`w-full h-11 pl-10 pr-4 bg-[#FAF8FB] focus:bg-white text-[#1B0B1E] text-sm font-medium border rounded-xl outline-none transition-all ${
                                  errors.phone
                                    ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
                                    : 'border-[#E2DAE6] focus:border-[#331638] focus:ring-2 focus:ring-[#331638]/15'
                                }`}
                              />
                            </div>
                            {errors.phone && (
                              <p className="text-xs text-rose-500 mt-1 font-medium flex items-center gap-1">
                                <i className="fa-solid fa-circle-exclamation"></i>
                                <span>{errors.phone}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Primary Service Selection */}
                        <div>
                          <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                            Editing Category / Requirement
                          </label>
                          <div className="relative">
                            <select
                              value={formData.service}
                              onChange={(e) =>
                                setFormData({ ...formData, service: e.target.value })
                              }
                              className="w-full h-11 pl-4 pr-10 appearance-none bg-[#FAF8FB] focus:bg-white text-[#1B0B1E] text-sm font-medium border border-[#E2DAE6] rounded-xl outline-none focus:border-[#331638] focus:ring-2 focus:ring-[#331638]/15 transition-all cursor-pointer">
                              <option value="Real Estate HDR">
                                Real Estate HDR &amp; Day to Dusk
                              </option>
                              <option value="Portrait Retouching">
                                Portrait &amp; High-End Skin Retouching
                              </option>
                              <option value="Clipping Path & Masking">
                                Handcrafted Clipping Path &amp; Hair Masking
                              </option>
                              <option value="E-Commerce Product Imagery">
                                E-Commerce Marketplace Product Editing
                              </option>
                              <option value="Jewelry Photo Polish">
                                High-End Macro Jewelry Retouching
                              </option>
                              <option value="Fashion & Ghost Mannequin">
                                Fashion Ghost Mannequin &amp; Apparel
                              </option>
                              <option value="Photoshop Special Effects">
                                Photoshop Creative &amp; Photo Restoration
                              </option>
                              <option value="360 Virtual Tour">
                                360° Virtual Tour &amp; Panoramas
                              </option>
                              <option value="Other Custom Services">
                                Other Custom Request
                              </option>
                            </select>
                            <span className="absolute inset-y-0 right-0 w-10 flex items-center justify-center pointer-events-none text-[#331638]">
                              <i className="fa-solid fa-chevron-down text-xs" />
                            </span>
                          </div>
                        </div>

                        {/* Description */}
                        <div>
                          <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                            Project Details / Instructions{' '}
                            <span className="text-rose-500">*</span>
                          </label>
                          <textarea
                            rows={4}
                            value={formData.description}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                description: e.target.value,
                              })
                            }
                            placeholder="Tell us about the number of images, preferred turnaround time, styling guidelines, or any specific instructions..."
                            className={`w-full p-4 bg-[#FAF8FB] focus:bg-white text-[#1B0B1E] text-sm font-medium border rounded-xl outline-none transition-all leading-relaxed resize-none ${
                              errors.description
                                ? 'border-rose-400 focus:ring-2 focus:ring-rose-200'
                                : 'border-[#E2DAE6] focus:border-[#331638] focus:ring-2 focus:ring-[#331638]/15'
                            }`}></textarea>
                          {errors.description && (
                            <p className="text-xs text-rose-500 mt-1 font-medium flex items-center gap-1">
                              <i className="fa-solid fa-circle-exclamation"></i>
                              <span>{errors.description}</span>
                            </p>
                          )}
                        </div>

                        {/* File Upload Box */}
                        <div>
                          <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                            Attach Sample Photos (Optional)
                          </label>
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            className="industrial-card border-2 border-dashed border-[#E2DAE6] hover:border-[#331638] rounded-xl p-5 text-center cursor-pointer bg-[#FAF8FB] hover:bg-[#F7F1F8]/60 transition-all group">
                            <input
                              ref={fileInputRef}
                              multiple
                              type="file"
                              className="hidden"
                              onChange={handleFileChange}
                              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                            />
                            <div className="industrial-icon-socket w-11 h-11 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] group-hover:bg-[#331638] group-hover:border-[#331638] text-[#331638] group-hover:text-white flex items-center justify-center mx-auto text-lg mb-2 transition-all duration-200 shadow-sm">
                              <i className="fa-solid fa-cloud-arrow-up text-[#331638] group-hover:text-white transition-colors"></i>
                            </div>
                            <p className="text-sm font-bold text-[#1B0B1E] mb-0.5 break-words">
                              {selectedFiles.length > 0 ? (
                                <span className="text-[#331638] break-all">
                                  {selectedFiles.length} file(s) attached:{' '}
                                  {selectedFiles.map((f) => f.name).join(', ')}
                                </span>
                              ) : (
                                'Click to browse or drop sample files here'
                              )}
                            </p>
                            <p className="text-xs text-[#5C4D61] mb-0">
                              Images only (JPG, PNG, WEBP) up to 2 MB each. For larger batches, share a cloud folder link above.
                            </p>
                          </div>
                          {errors.files && (
                            <p className="text-xs text-rose-500 mt-1.5 font-medium flex items-center gap-1">
                              <i className="fa-solid fa-circle-exclamation"></i>
                              <span>{errors.files}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4 pt-2">
                        {submitError && (
                          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
                            <i className="fa-solid fa-circle-exclamation mt-0.5 shrink-0"></i>
                            <span>{submitError}</span>
                          </div>
                        )}
                        {/* Consent Checkbox */}
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            id="consentSms"
                            checked={formData.consentSms}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                consentSms: e.target.checked,
                              })
                            }
                            className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#331638] text-[#331638] focus:ring-[#331638] cursor-pointer shrink-0"
                          />
                          <label
                            htmlFor="consentSms"
                            className="text-xs text-[#5C4D61] leading-relaxed cursor-pointer">
                            I agree to receive communications regarding my project quotation and service updates. We respect your privacy and will never share your email with third parties.
                          </label>
                        </div>

                        {/* Submit Button */}
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full py-4 rounded-xl bg-gradient-to-r from-[#331638] via-[#4A2052] to-[#6B3278] hover:from-[#4A2052] hover:to-[#7B398A] text-white font-bold text-sm uppercase tracking-wider shadow-lg shadow-[#331638]/25 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer">
                          {isSubmitting ? (
                            <>
                              <i className="fa-solid fa-circle-notch fa-spin"></i>
                              <span>Submitting Request...</span>
                            </>
                          ) : (
                            <>
                              <i className={normalizeFaIcon(quoteIcon, 'fa-regular fa-paper-plane')}></i>
                              <span>{quoteButtonText}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: GLOBAL HUBS, MAP & ASSURANCE (5 COLS, FLUSH ALIGNED) */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {/* Global Facilities Card */}
              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E2DAE6] shadow-sm">
                <div className="flex items-center gap-3 pb-4 mb-4 border-b border-[#EFE9F2]">
                  <div className="w-10 h-10 rounded-xl bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] flex items-center justify-center text-base shrink-0">
                    <i className={normalizeFaIcon(hubsIcon, 'fa-solid fa-earth-americas')}></i>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-[#1B0B1E] leading-tight mb-0.5">
                      {hubsTitle}
                    </h3>
                    <p className="text-xs text-[#5C4D61] mb-0">
                      {hubsSubtitle}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {locations.map((loc, locIdx) => (
                    <div
                      key={loc.id}
                      className="p-4 rounded-xl bg-[#FAF8FB] border border-[#E2DAE6] hover:border-[#331638]/40 transition-all">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-[#331638] shrink-0"></span>
                          <h4 className="font-display text-sm font-bold text-[#1B0B1E] mb-0">
                            {loc.title}
                          </h4>
                        </div>
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-[#E2DAE6] text-[#7E6E85] shrink-0">
                          HUB // {String(locIdx + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <p className="text-xs text-[#5C4D61] leading-relaxed pl-4 mb-0">
                        {loc.address}
                      </p>
                      {loc.phone && (
                        <p className="font-mono text-xs font-semibold text-[#331638] mt-1.5 pl-4 mb-0">
                          Direct: {loc.phone}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Google Map Card */}
              <div className="bg-white rounded-2xl p-3 border border-[#E2DAE6] shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-2 pb-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5C4D61]">
                    STUDIO HQ // LOCATION MAP
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
                <div className="w-full h-64 sm:h-[268px] rounded-xl overflow-hidden relative border border-[#E2DAE6]">
                  <iframe
                    src={mapEmbedUrl}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen={false}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title="One Nine Headquarters Location"></iframe>
                </div>
              </div>

              {/* Security & Confidentiality Badges (Fills remaining column height flush) */}
              <div className="flex-1 flex flex-col justify-between bg-[#160819] bg-gradient-to-br from-[#160819] to-[#331638] text-white rounded-2xl p-6 shadow-md border border-[#D8B4FE]/20">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3.5 mb-4 border-b border-white/10">
                    <h4 className="font-display text-base font-extrabold text-white flex items-center gap-2 mb-0">
                      <i className={`${securityIcon} text-[#D8B4FE]`}></i>
                      <span>{securityTitle}</span>
                    </h4>
                  </div>
                  <div className="space-y-3 text-xs text-[#D7C8DB] leading-relaxed">
                    {securityItems.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2.5">
                        <i className={`${normalizeFaIcon(item.icon, 'fa-solid fa-circle-check')} text-[#D8B4FE] mt-1 text-xs shrink-0`}></i>
                        <span className="leading-relaxed">
                          {item.label && <strong className="text-white font-bold">{item.label} </strong>}
                          {item.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-5 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-[#E9D5FF]/90">
                  <span>ENCRYPTED SFTP &amp; CLOUD PIPELINE</span>
                  <span className="text-emerald-400 font-bold">VERIFIED</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CLIENT FAQ SECTION (Matches Home Page FAQ UI) */}
      <FAQSection
        initialFaqs={contactFaqs}
        badge={faqBadge}
        heading={faqTitle}
        subtitle={faqSubtitle}
      />

      {/* 5. UNIFIED PROFESSIONAL CTA */}
      <PageCTA
        badge="24/7 Studio Concierge"
        badgeIcon="fa-solid fa-wand-magic-sparkles"
        title="Ready to Test Our Editing Quality?"
        description="Explore our before-and-after portfolio or browse all specialized image editing services."
        buttonText="View Sample Gallery"
        buttonLink="/sample-images"
        secondaryButtonText="Explore All Services"
        secondaryButtonLink="/services"
      />
    </div>
  );
};
