import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/app/api/_lib/security";

interface AttachmentInput {
  name?: string;
  sizeBytes?: number;
  sizeLabel?: string;
  url?: string;
}

interface IncomingBody {
  fullName?: string;
  email?: string;
  phone?: string;
  service?: string;
  description?: string;
  consentSms?: boolean;
  source?: string;
  attachments?: AttachmentInput[];
  pageUrl?: string;
  /** Honeypot: real form always sends this empty; bots that fill it are dropped. */
  website?: string;
}

const LIMITS = {
  fullName: 100,
  email: 254,
  phone: 32,
  service: 100,
  description: 5000,
  source: 100,
  pageUrl: 2048,
  attachments: 5,
  attachmentName: 255,
  attachmentUrl: 2048,
} as const;

const GENERIC_ERROR =
  "We could not submit your request right now. Please try again shortly.";

function generateSubmissionId(): string {
  const now = new Date();
  const datePart = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, "0"),
    String(now.getUTCDate()).padStart(2, "0"),
  ].join("");
  const randPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `INQ-${datePart}-${randPart}`;
}

function formatAttachmentsText(attachments?: AttachmentInput[]): string {
  if (!Array.isArray(attachments) || attachments.length === 0) {
    return "None";
  }

  return attachments
    .map((item) => {
      const name = String(item?.name || "Unnamed file").trim();
      const size = item?.sizeLabel ? ` (${item.sizeLabel})` : "";
      const url = item?.url ? ` - ${item.url}` : "";
      return `${name}${size}${url}`;
    })
    .join(" | ");
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "contact", 5, 10 * 60 * 1000);
  if (limited) return limited;
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 64 * 1024) {
      return NextResponse.json(
        { success: false, error: "Submission is too large." },
        { status: 413 },
      );
    }
    const body = (await request.json().catch(() => null)) as IncomingBody | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid request payload." },
        { status: 400 },
      );
    }

    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").trim();
    const service = String(body.service || "General Enquiry").trim();
    const description = String(body.description || "").trim();
    const source = String(body.source || "Contact Us Page").trim();
    const pageUrl = String(body.pageUrl || "").trim();

    if (String(body.website || "").trim()) {
      // Honeypot tripped: pretend success, store nothing.
      return NextResponse.json({ success: true, message: "Inquiry received." });
    }

    const tooLong =
      fullName.length > LIMITS.fullName ||
      email.length > LIMITS.email ||
      phone.length > LIMITS.phone ||
      service.length > LIMITS.service ||
      description.length > LIMITS.description ||
      source.length > LIMITS.source ||
      pageUrl.length > LIMITS.pageUrl ||
      (Array.isArray(body.attachments) &&
        (body.attachments.length > LIMITS.attachments ||
          body.attachments.some(
            (a) =>
              String(a?.name || "").length > LIMITS.attachmentName ||
              String(a?.url || "").length > LIMITS.attachmentUrl,
          )));
    if (tooLong) {
      return NextResponse.json(
        { success: false, error: "One or more fields are too long." },
        { status: 400 },
      );
    }
    // Attachment links must be our own Cloudinary uploads, not arbitrary URLs.
    if (
      Array.isArray(body.attachments) &&
      body.attachments.some((a) => {
        if (!a?.url) return false;
        try {
          const u = new URL(String(a.url));
          return u.protocol !== "https:" || u.hostname !== "res.cloudinary.com";
        } catch {
          return true;
        }
      })
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid attachment link." },
        { status: 400 },
      );
    }

    if (!fullName) {
      return NextResponse.json(
        { success: false, error: "Full Name is required." },
        { status: 400 },
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "A valid Work Email is required." },
        { status: 400 },
      );
    }

    if (!phone) {
      return NextResponse.json(
        { success: false, error: "Phone Number is required." },
        { status: 400 },
      );
    }

    const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim();
    if (!webhookUrl) {
      console.error(
        "[api/contact] GOOGLE_SHEET_WEBHOOK_URL is not configured in environment variables.",
      );
      return NextResponse.json(
        { success: false, error: GENERIC_ERROR },
        { status: 503 },
      );
    }

    const submissionId = generateSubmissionId();
    const submittedAt = new Date().toISOString();
    const attachmentsText = formatAttachmentsText(body.attachments);
    const consentValue =
      typeof body.consentSms === "boolean"
        ? body.consentSms
          ? "Yes"
          : "No"
        : "Not Applicable";

    const sheetPayload = {
      secret: process.env.GOOGLE_SHEET_WEBHOOK_SECRET?.trim() || "",
      submissionId,
      submittedAt,
      source,
      fullName,
      email,
      phone,
      service,
      description: description || "(No additional project instructions provided)",
      attachments: attachmentsText,
      consentSms: consentValue,
      pageUrl,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    let gsResponse: Response;
    try {
      gsResponse = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(sheetPayload),
        redirect: "follow",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    const rawText = await gsResponse.text();
    let parsed: { ok?: boolean; error?: string; message?: string } | null = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }

    if (!gsResponse.ok || !parsed || parsed.ok !== true) {
      console.error("[api/contact] Google Apps Script error:", {
        status: gsResponse.status,
        bodyPreview: rawText.slice(0, 400),
      });
      return NextResponse.json(
        { success: false, error: GENERIC_ERROR },
        { status: 502 },
      );
    }

    return NextResponse.json({
      success: true,
      submissionId,
      message: "Inquiry received. We will get back to you shortly.",
    });
  } catch (error) {
    console.error("[api/contact] Unexpected error:", error);
    return NextResponse.json(
      {
        success: false,
        error: GENERIC_ERROR,
      },
      { status: 500 },
    );
  }
}
