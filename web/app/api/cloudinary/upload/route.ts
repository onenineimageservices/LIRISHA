import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit, requireAdmin } from "@/app/api/_lib/security";

const CONTACT_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const ADMIN_MAX_BYTES = 10 * 1024 * 1024; // 10 MB (Cloudinary Free image limit)

const CONTACT_ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const CONTACT_ALLOWED_EXTS = /\.(jpe?g|png|webp)$/i;

const ADMIN_ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "image/x-icon",
  "image/vnd.microsoft.icon",
  "image/avif",
]);
const ADMIN_ALLOWED_EXTS = /\.(jpe?g|png|webp|gif|svg|ico|avif)$/i;

function sanitizeFolder(raw: string): string {
  const clean = raw
    .trim()
    .replace(/[^a-zA-Z0-9/_-]/g, "_")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\/{2,}/g, "/");
  return clean || "photos";
}

function addAutoOptimizationTransform(
  secureUrl: string,
  fileName: string,
  mimeType: string,
  folder: string
): string {
  // Do not apply raster f_auto transform to SVG/ICO vector or favicon files
  if (/\.svg$/i.test(fileName) || /\.ico$/i.test(fileName) || mimeType.includes("svg") || mimeType.includes("icon")) {
    return secureUrl;
  }
  const marker = "/image/upload/";
  const idx = secureUrl.indexOf(marker);
  if (idx === -1) return secureUrl;
  // For 360° equirectangular panoramas, keep WebGL-compatible JPEG and cap width at 4096px
  // so mobile & desktop GPUs never fail texture upload or AVIF decoding.
  const transform =
    folder === "panorama360" || folder.endsWith("/panorama360")
      ? "c_limit,w_4096,f_jpg,q_auto"
      : "f_auto,q_auto";
  return `${secureUrl.slice(0, idx + marker.length)}${transform}/${secureUrl.slice(idx + marker.length)}`;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    // Default scope is the restricted public contact scope, never admin.
    const scope = String(formData.get("scope") || "contact").trim().toLowerCase();
    if (scope !== "contact" && scope !== "admin") {
      return NextResponse.json(
        { success: false, error: "Invalid upload scope." },
        { status: 400 }
      );
    }
    if (scope === "admin") {
      const authError = await requireAdmin(request);
      if (authError) return authError;
    } else {
      const limited = rateLimit(request, "contact-upload", 10, 10 * 60 * 1000);
      if (limited) return limited;
    }
    // Public contact uploads always land in one fixed folder; the
    // caller-supplied folder is honoured only for verified admins.
    const requestedFolder =
      scope === "admin"
        ? sanitizeFolder(String(formData.get("folder") || "photos"))
        : "contact-samples";

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
    const baseFolder = sanitizeFolder(process.env.CLOUDINARY_BASE_FOLDER || "onenine");

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        {
          success: false,
          error: "Image storage is not available right now. Please try again later.",
        },
        { status: 503 }
      );
    }


    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: "No image file provided." },
        { status: 400 }
      );
    }

    const isContact = scope === "contact";
    const maxBytes = isContact ? CONTACT_MAX_BYTES : ADMIN_MAX_BYTES;
    const allowedTypes = isContact ? CONTACT_ALLOWED_TYPES : ADMIN_ALLOWED_TYPES;
    const allowedExts = isContact ? CONTACT_ALLOWED_EXTS : ADMIN_ALLOWED_EXTS;

    const mime = (file.type || "").toLowerCase();
    const fileName = file.name || "image";
    const typeOk = isContact
      ? allowedTypes.has(mime) && allowedExts.test(fileName)
      : (mime && allowedTypes.has(mime)) || allowedExts.test(fileName);

    if (file.size === 0) {
      return NextResponse.json(
        { success: false, error: "The selected file is empty." },
        { status: 400 }
      );
    }

    if (!typeOk) {
      return NextResponse.json(
        {
          success: false,
          error: isContact
            ? "Only JPG, PNG, and WEBP image files are allowed."
            : "Unsupported file format. Please upload a valid image file.",
        },
        { status: 400 }
      );
    }

    if (file.size > maxBytes) {
      return NextResponse.json(
        {
          success: false,
          error: isContact
            ? "Each image must be 2 MB or smaller."
            : "Image exceeds the 10 MB Cloudinary free-tier upload limit.",
        },
        { status: 400 }
      );
    }

    const folder = `${baseFolder}/${requestedFolder}`;
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const uploadBody = new FormData();
    uploadBody.append("file", file);
    uploadBody.append("api_key", apiKey);
    uploadBody.append("timestamp", String(timestamp));
    uploadBody.append("folder", folder);
    uploadBody.append("signature", signature);

    const cldResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: "POST",
        body: uploadBody,
      }
    );

    const cldJson = (await cldResponse.json().catch(() => null)) as
      | { secure_url?: string; public_id?: string; bytes?: number; format?: string; error?: { message?: string } }
      | null;

    if (!cldResponse.ok || !cldJson?.secure_url) {
      return NextResponse.json(
        {
          success: false,
          error: "Image upload failed. Please try again.",
        },
        { status: 502 }
      );
    }

    const optimizedUrl = addAutoOptimizationTransform(
      cldJson.secure_url,
      fileName,
      mime,
      requestedFolder
    );

    return NextResponse.json({
      success: true,
      url: optimizedUrl,
      rawUrl: cldJson.secure_url,
      publicId: cldJson.public_id,
      bytes: cldJson.bytes,
      format: cldJson.format,
    });
  } catch (err) {
    console.error("[api/cloudinary/upload] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to upload image. Please try again.",
      },
      { status: 500 }
    );
  }
}
