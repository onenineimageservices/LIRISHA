"use client";

import React, { useState } from "react";
import { serializeJsonLd } from "@/lib/jsonLd";

export interface FAQItem {
  question?: string;
  answer?: string;
  q?: string;
  a?: string;
}

export interface FAQSectionProps {
  initialFaqs?: FAQItem[];
  heading?: string;
  badge?: string;
  subtitle?: string;
}

const defaultFaqs: FAQItem[] = [
  {
    question: "Do you offer free trial edits before contract commitment?",
    answer:
      "Yes. We provide up to 5 complimentary sample edits for studios and high-volume brands. This allows you to verify our turnaround, layer structure, and color consistency on your own raw captures before starting a project.",
  },
  {
    question: "What is your standard turnaround time, and can you rush overnight?",
    answer:
      "Our standard delivery is 24 hours. For high-priority production runs, we provide 12-hour rush turnarounds so you can shoot during the day and have finalized, retouched files on your desk the following morning.",
  },
  {
    question: "Do you offer volume-based tiered discounts?",
    answer:
      "Absolutely. We offer dedicated editor team structures and tiered volume rates based on monthly image volumes, drastically reducing your studio's cost per image at scale.",
  },
  {
    question: "Which file formats do you accept and deliver?",
    answer:
      "We accept RAW (CR2, CR3, NEF, ARW, DNG), TIFF, PSD, and JPEG formats. Deliverables can be exported in layered PSD with non-destructive adjustment masks, high-res TIFF, web-optimized JPEG, or transparent PNG.",
  },
  {
    question: "How do you guarantee client data privacy and image security?",
    answer:
      "We operate under bilateral non-disclosure agreements (NDAs) with biometrically restricted editing facilities. Editor terminals have USB and external storage ports physically disabled, and files are transferred via end-to-end encrypted SFTP pipelines.",
  },
];

export const FAQSection: React.FC<FAQSectionProps> = ({ initialFaqs, heading, badge, subtitle }) => {
  const rawFaqs = initialFaqs && initialFaqs.length > 0 ? initialFaqs : defaultFaqs;
  const activeFaqs = rawFaqs.map((item) => ({
    question: item.question || item.q || "",
    answer: item.answer || item.a || "",
  }));
  const activeHeading = heading || "Frequently Asked Questions";
  const activeBadge = badge || "Got Questions?";
  const activeSubtitle =
    subtitle ||
    "Everything you need to know about our outsourcing turnaround, quality guarantees, and sample workflows.";
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFAQ = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  const validFaqs = activeFaqs.filter((f) => f.question.trim() && f.answer.trim());
  const faqJsonLd =
    validFaqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: validFaqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        }
      : null;

  return (
    <section className="py-12 sm:py-16 lg:py-28 bg-[#FAF8FB] border-t border-[#E2DAE6] industrial-grid-bg">
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
        />
      )}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-14 reveal-header">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-mono text-[11px] font-bold uppercase tracking-widest text-[#331638] bg-[#F4EFF6] border border-[#E2D6E7] mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-[#331638]" />
            <span>{activeBadge}</span>
          </div>

          <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold text-[#1B0B1E] tracking-tight leading-tight">
            {activeHeading}
          </h2>

          <p className="mt-3 text-sm sm:text-base text-[#5C4D61] max-w-xl mx-auto">
            {activeSubtitle}
          </p>
        </div>

        {/* FAQ Accordion Stack */}
        <div className="space-y-3 sm:space-y-3.5">
          {activeFaqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isOpen
                    ? "bg-white border-[#331638]/50 shadow-md ring-1 ring-[#331638]/12"
                    : "bg-white border-[#E2DAE6] hover:border-[#331638]/35 shadow-sm"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleFAQ(index)}
                  className="w-full text-left p-4 sm:p-6 flex items-start sm:items-center justify-between gap-3 sm:gap-4 font-bold bg-transparent text-[#1B0B1E] hover:text-[#331638] focus:outline-none transition-colors"
                  aria-expanded={isOpen}
                >
                  <span className="flex items-start sm:items-center gap-3 sm:gap-3.5 text-[15px] sm:text-lg leading-snug text-[#1B0B1E] min-w-0">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums px-2 sm:px-2.5 py-1 rounded-lg border shrink-0 transition-colors ${
                        isOpen
                          ? "bg-[#331638] text-white border-[#331638]"
                          : "bg-[#F4EFF6] text-[#331638] border-[#E2D6E7]"
                      }`}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="font-display text-[#1B0B1E]">{faq.question}</span>
                  </span>
                  <span
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 transition-colors duration-200 ${
                      isOpen
                        ? "bg-[#331638] border-[#331638] text-white"
                        : "bg-[#F4EFF6] border-[#E2D6E7] text-[#331638]"
                    }`}
                  >
                    <i
                      className={`fa-solid fa-chevron-down text-xs transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-white" : "text-[#331638]"
                      }`}
                    />
                  </span>
                </button>

                {isOpen && (
                  <div className="px-4 pb-5 sm:px-6 sm:pb-6 text-sm sm:text-base text-[#5C4D61] leading-relaxed border-t border-[#E5DCE8]/70 pt-3.5 sm:pt-4">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
