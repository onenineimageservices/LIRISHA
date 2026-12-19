import { uploadToCloudinary, validateContactImageFile } from "@/lib/cloudinary/client";

export interface ContactFormPayload {
  fullName: string;
  email: string;
  phone: string;
  service: string;
  description: string;
  consentSms?: boolean;
  source: "Contact Us Page" | "Homepage Enquiry Form";
  files?: File[];
}

export interface AttachedFileInfo {
  name: string;
  sizeBytes: number;
  sizeLabel: string;
  url?: string;
}

export interface ContactSubmitResponse {
  success: boolean;
  submissionId?: string;
  message?: string;
  error?: string;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

async function prepareAttachmentMetadata(files: File[]): Promise<AttachedFileInfo[]> {
  if (!files || files.length === 0) return [];

  for (const file of files) {
    const validationError = validateContactImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }
  }

  const results = await Promise.all(
    files.map(async (file) => {
      const info: AttachedFileInfo = {
        name: file.name,
        sizeBytes: file.size,
        sizeLabel: formatBytes(file.size),
      };

      // Attachment upload failure must surface: never submit an enquiry
      // that silently dropped the customer's images.
      const uploaded = await uploadToCloudinary(file, "contact-samples", "contact");
      if (!uploaded.url) {
        throw new Error(
          `Could not upload "${file.name}"${uploaded.error ? `: ${uploaded.error}` : ""}. ` +
            "Please remove it or try again.",
        );
      }
      info.url = uploaded.url;

      return info;
    }),
  );

  return results;
}

export async function submitContactInquiry(
  payload: ContactFormPayload,
): Promise<ContactSubmitResponse> {
  if ((payload.files || []).length > 5) {
    throw new Error("Please attach at most 5 images.");
  }
  const attachments = await prepareAttachmentMetadata(payload.files || []);

  const response = await fetch("/api/contact", {
    signal: AbortSignal.timeout(30_000),
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fullName: payload.fullName.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      service: payload.service.trim(),
      description: payload.description.trim(),
      consentSms: payload.consentSms,
      source: payload.source,
      attachments,
      website: "",
      pageUrl: typeof window !== "undefined" ? window.location.href : "",
    }),
  });

  const data = (await response.json().catch(() => ({}))) as ContactSubmitResponse;

  if (!response.ok || !data.success) {
    throw new Error(
      data.error ||
        "We could not submit your request right now. Please try again or email us directly.",
    );
  }

  return data;
}
