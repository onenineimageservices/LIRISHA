"use client";

import React, { useState } from "react";
import { normalizeFaIcon } from "@/lib/icons";
import { submitContactInquiry } from "@/lib/api/contact";
import { validateContactImageFile } from "@/lib/cloudinary/client";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export interface EnquiryFormProps {
  initialData?: {
    badge?: string;
    heading?: string;
    subtitle?: string;
    buttonText?: string;
    buttonIcon?: string;
    uploadIcon?: string;
    successIcon?: string;
    successHeading?: string;
    successMessage?: string;
    securityNote?: string;
    scopeTags?: string[];
  };
}

const defaultScopeTags = [
  "Real Estate HDR",
  "Clipping Path",
  "Portrait Retouching",
  "Wedding Post-Processing",
  "E-Commerce Catalog",
];

export const EnquiryForm: React.FC<EnquiryFormProps> = ({ initialData }) => {
  const badge = initialData?.badge || "Fast Turnaround Guarantee";
  const heading = initialData?.heading || "Get Your Free Quote & 5 Sample Edits";
  const subtitle =
    initialData?.subtitle ||
    "Tell us about your shoot volume, deadlines, and requirements. We will tailor a dedicated workflow for your studio.";
  const buttonText = initialData?.buttonText || "Submit Free Trial Request";
  const buttonIcon = initialData?.buttonIcon || "fa-solid fa-arrow-right";
  const uploadIcon = initialData?.uploadIcon || "fa-solid fa-cloud-arrow-up";
  const successIcon = initialData?.successIcon || "fa-solid fa-check";
  const successHeading = initialData?.successHeading || "Request Received!";
  const successMessage =
    initialData?.successMessage ||
    "Thank you for contacting One Nine. Our senior post-production lead will review your files and get back to you with calibrated samples within 12 hours.";
  const securityNote =
    initialData?.securityNote ||
    "Under strict bilateral NDA. We never share or publish your images.";
  const scopeTags =
    initialData?.scopeTags && initialData.scopeTags.length > 0
      ? initialData.scopeTags
      : defaultScopeTags;

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    requirements: "",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.fullName.trim()) errs.fullName = "Please enter your name";
    if (!formData.email.trim() || !formData.email.includes("@")) {
      errs.email = "Please enter a valid work email";
    }
    if (!formData.phone.trim()) errs.phone = "Please enter your phone number";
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

    const matchedTags = scopeTags.filter((tag) =>
      formData.requirements.includes(tag),
    );
    const derivedService =
      matchedTags.length > 0 ? matchedTags.join(", ") : "General Enquiry";

    try {
      const result = await submitContactInquiry({
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        service: derivedService,
        description: formData.requirements,
        source: "Homepage Enquiry Form",
        files: selectedFile ? [selectedFile] : [],
      });

      setSubmissionId(result.submissionId || null);
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Failed to submit your enquiry. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="enquiry" className="py-10 sm:py-12 lg:py-16 bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Stand-Out Two-Tone Obsidian-Plum Compact Intake Console */}
        <div className="relative overflow-hidden rounded-2xl bg-[#160819] bg-gradient-to-br from-[#130616] via-[#220D27] to-[#331638] border border-[#331638] shadow-[0_28px_70px_-18px_rgba(27,11,30,0.42)] p-4 sm:p-8 lg:p-10 reveal">
          <div className="absolute inset-0 industrial-grid-dark pointer-events-none" />
          <div className="absolute -top-28 -right-24 w-96 h-96 bg-[#A855F7]/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 lg:gap-9 items-center">
            {/* LEFT PANEL (5 COLS): Compact Editorial + Pilot Workflow Specs */}
            <div className="lg:col-span-5 text-white space-y-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg font-mono text-[10.5px] font-bold uppercase tracking-widest text-[#E9D5FF] bg-white/10 border border-white/15">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{badge}</span>
                </span>
                <span className="font-mono text-[10px] font-bold text-emerald-400 hidden sm:inline">
                  12H SLA ACTIVE
                </span>
              </div>

              <div>
                <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.35rem] font-extrabold text-white tracking-tight leading-[1.12] mb-2">
                  {heading}
                </h2>
                <p className="text-sm text-[#EADDF0]/85 leading-relaxed mb-0">
                  {subtitle}
                </p>
              </div>

              {/* Compact 3-Step Pilot Intake Specs */}
              <div className="space-y-2.5 pt-2 border-t border-white/10">
                {[
                  { code: "01", title: "Upload up to 5 raw sample files" },
                  { code: "02", title: "Style & color-profile calibration" },
                  { code: "03", title: "Delivery & custom quote in 12–24h" },
                ].map((step) => (
                  <div
                    key={step.code}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10"
                  >
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[#331638] border border-[#D8B4FE]/30 text-[#E9D5FF] shrink-0">
                      {step.code}
                    </span>
                    <span className="text-xs font-semibold text-white/95">
                      {step.title}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-[11px] text-[#D7C8DB]/90 flex items-center gap-2 mb-0">
                  <i className="fa-solid fa-lock text-[#D8B4FE] text-[10px] shrink-0" />
                  <span>{securityNote}</span>
                </p>
                <a
                  href={buildWhatsAppUrl("Hi One Nine team, I'd like to send sample files for a free trial.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-300/35 text-xs font-bold text-emerald-200 hover:text-white transition-colors"
                >
                  <i className="fa-brands fa-whatsapp text-sm text-emerald-300" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>

            {/* RIGHT PANEL (7 COLS): Compact Form Card */}
            <div className="lg:col-span-7">
              {submitted ? (
                <div className="bg-white rounded-xl p-8 sm:p-10 shadow-xl text-center">
                  <div className="w-14 h-14 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl mx-auto mb-4 border border-emerald-200">
                    <i className={normalizeFaIcon(successIcon, "fa-solid fa-check")} />
                  </div>

                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1B0B1E] mb-2">
                    {successHeading}
                  </h3>

                  <p className="text-sm text-[#5C4D61] leading-relaxed max-w-md mx-auto mb-6">
                    {successMessage}
                  </p>
                  {submissionId && (
                    <p className="font-mono text-xs text-[#331638] bg-[#F4EFF6] border border-[#DFC7E5] inline-block px-3 py-1 rounded-lg mb-6">
                      Reference ID: {submissionId}
                    </p>
                  )}

                  <div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setSubmissionId(null);
                      setFormData({
                        fullName: "",
                        email: "",
                        phone: "",
                        requirements: "",
                      });
                      setSelectedFile(null);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-[#331638] hover:bg-[#4A2052] transition-colors"
                  >
                    <span>Send Another Enquiry</span>
                  </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="bg-white rounded-xl p-4 sm:p-6 shadow-xl border border-white/20 space-y-4"
                >
                  {/* Row 1: Compact 3-Column Identity Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Sarah Jenkins"
                        value={formData.fullName}
                        onChange={(e) =>
                          setFormData({ ...formData, fullName: e.target.value })
                        }
                        className={`w-full h-10 px-3.5 rounded-lg border text-xs sm:text-sm text-[#1B0B1E] placeholder-slate-400 bg-[#FAF8FB] focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                          errors.fullName
                            ? "border-rose-400 focus:ring-rose-200"
                            : "border-[#E2DAE6] focus:border-[#331638] focus:ring-[#331638]/15"
                        }`}
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-[11px] text-rose-500 font-medium mb-0">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Work Email <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        placeholder="sarah@studio.com"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        className={`w-full h-10 px-3.5 rounded-lg border text-xs sm:text-sm text-[#1B0B1E] placeholder-slate-400 bg-[#FAF8FB] focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                          errors.email
                            ? "border-rose-400 focus:ring-rose-200"
                            : "border-[#E2DAE6] focus:border-[#331638] focus:ring-[#331638]/15"
                        }`}
                      />
                      {errors.email && (
                        <p className="mt-1 text-[11px] text-rose-500 font-medium mb-0">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Phone <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        placeholder="+1 (555) 000-0000"
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({ ...formData, phone: e.target.value })
                        }
                        className={`w-full h-10 px-3.5 rounded-lg border text-xs sm:text-sm text-[#1B0B1E] placeholder-slate-400 bg-[#FAF8FB] focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                          errors.phone
                            ? "border-rose-400 focus:ring-rose-200"
                            : "border-[#E2DAE6] focus:border-[#331638] focus:ring-[#331638]/15"
                        }`}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-[11px] text-rose-500 font-medium mb-0">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Scope Tags + Compact Requirements */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-slate-700 mb-0">
                        Project Scope &amp; Volume
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {scopeTags.map((tag) => {
                          const isSelected = formData.requirements.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  requirements: prev.requirements.includes(tag)
                                    ? prev.requirements
                                    : prev.requirements
                                    ? `${prev.requirements}, ${tag}`
                                    : `${tag} — `,
                                }))
                              }
                              className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold border transition-all active:scale-[0.97] ${
                                isSelected
                                  ? "bg-[#331638] text-white border-[#331638]"
                                  : "bg-[#FAF8FB] text-[#5C4D61] border-[#E2DAE6] hover:border-[#331638]/40 hover:text-[#331638]"
                              }`}
                            >
                              + {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="e.g. 500 catalog photos/week, white background, 24h turnaround..."
                      value={formData.requirements}
                      onChange={(e) =>
                        setFormData({ ...formData, requirements: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DAE6] text-xs sm:text-sm text-[#1B0B1E] placeholder-slate-400 bg-[#FAF8FB] focus:bg-white focus:border-[#331638] focus:outline-none focus:ring-2 focus:ring-[#331638]/15 transition-all resize-none"
                    />
                  </div>

                  {submitError && (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
                      <i className="fa-solid fa-circle-exclamation mt-0.5 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {/* Row 3: Compact Upload Dropzone + Submit Button Side-by-Side */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch pt-0.5">
                    <label
                      htmlFor="sample-file"
                      className="sm:col-span-7 group industrial-card flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-dashed border-[#D6C9DC] hover:border-[#331638] bg-[#FAF8FB] hover:bg-[#F7F1F8]/60 cursor-pointer transition-all mb-0"
                    >
                      <span className="industrial-icon-socket w-8 h-8 rounded-lg bg-[#F4EFF6] border border-[#E2D6E7] text-[#331638] group-hover:bg-[#331638] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                        <i className={`${normalizeFaIcon(uploadIcon, "fa-solid fa-cloud-arrow-up")} text-xs text-[#331638] group-hover:text-white transition-colors`} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1B0B1E] truncate">
                          {selectedFile ? selectedFile.name : "Attach Sample Images (Optional)"}
                        </div>
                        <div className="text-[10.5px] text-[#5C4D61] truncate">
                          Images only (JPG, PNG, WEBP) up to 2 MB
                        </div>
                      </div>
                      <input
                        id="sample-file"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const err = validateContactImageFile(file);
                            if (err) {
                              setSubmitError(err);
                              setSelectedFile(null);
                              e.target.value = "";
                              return;
                            }
                            setSubmitError(null);
                            setSelectedFile(file);
                          }
                        }}
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="sm:col-span-5 py-3 px-5 rounded-xl bg-gradient-to-r from-[#331638] via-[#4A2052] to-[#6B3278] hover:from-[#4A2052] hover:to-[#7B398A] text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#331638]/25 hover:shadow-[#331638]/40 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <span>Submitting...</span>
                      ) : (
                        <>
                          <span>{buttonText}</span>
                          <i className={`${normalizeFaIcon(buttonIcon, "fa-solid fa-arrow-right")} text-[10px]`} />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
