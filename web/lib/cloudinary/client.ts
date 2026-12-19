import { getToken } from "@/lib/auth/token";

export const CONTACT_MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ADMIN_MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB (Cloudinary free-tier limit)
const SAFE_DIRECT_TARGET_BYTES = 9 * 1024 * 1024; // Compress raster images above 9 MB automatically
const VERCEL_SAFE_PROXY_BYTES = 4 * 1024 * 1024; // Keep proxy fallback under Vercel 4.5 MB body limit

const CONTACT_ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const CONTACT_ALLOWED_EXTS = /\.(jpe?g|png|webp)$/i;

export function validateContactImageFile(file: File): string | null {
  const mime = (file.type || "").toLowerCase();
  const isImageType = (mime && CONTACT_ALLOWED_TYPES.has(mime)) || CONTACT_ALLOWED_EXTS.test(file.name);
  if (!isImageType) {
    return `"${file.name}" is not allowed. Only JPG, PNG, or WEBP images are accepted.`;
  }
  if (file.size > CONTACT_MAX_IMAGE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return `"${file.name}" is ${sizeMb} MB. Only images up to 2 MB are allowed.`;
  }
  return null;
}

function addAutoOptimizationTransform(
  secureUrl: string,
  fileName: string,
  mimeType: string,
  folder: string
): string {
  if (/\.svg$/i.test(fileName) || /\.ico$/i.test(fileName) || mimeType.includes("svg") || mimeType.includes("icon")) {
    return secureUrl;
  }
  const marker = "/image/upload/";
  const idx = secureUrl.indexOf(marker);
  if (idx === -1) return secureUrl;
  const isPanorama = folder === "panorama360" || folder.endsWith("/panorama360");
  const transform = isPanorama
    ? "c_limit,w_4096,f_jpg,q_auto"
    : "f_auto,q_auto";
  return `${secureUrl.slice(0, idx + marker.length)}${transform}/${secureUrl.slice(idx + marker.length)}`;
}

async function prepareUploadFile(file: File, folder: string): Promise<File> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return file;
  }
  const mime = (file.type || "").toLowerCase();
  const isSvgOrIcon =
    mime.includes("svg") || mime.includes("icon") || mime.includes("gif") || /\.(svg|ico|gif)$/i.test(file.name);
  if (isSvgOrIcon) {
    return file;
  }

  const isPanorama = folder === "panorama360" || folder.endsWith("/panorama360");
  const needsSizeCompression = file.size > SAFE_DIRECT_TARGET_BYTES;

  // For smaller normal files (<= 9 MB) outside panorama360, upload untouched
  if (!needsSizeCompression && !isPanorama) {
    return file;
  }

  // Even for panorama360, only decode/re-encode if > 6 MB or > 4096px wide
  if (!needsSizeCompression && isPanorama && file.size <= 6 * 1024 * 1024) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not decode image"));
        el.src = objectUrl;
      });

      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;
      if (!srcW || !srcH) return file;

      const maxWidth = isPanorama ? 4096 : 4096;
      if (!needsSizeCompression && srcW <= maxWidth) {
        return file;
      }

      const scale = srcW > maxWidth ? maxWidth / srcW : 1;
      let targetW = Math.max(1, Math.round(srcW * scale));
      let targetH = Math.max(1, Math.round(srcH * scale));

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;

      let quality = 0.9;
      let blob: Blob | null = null;

      for (let attempt = 0; attempt < 4; attempt++) {
        canvas.width = targetW;
        canvas.height = targetH;
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", quality)
        );
        if (blob && blob.size <= SAFE_DIRECT_TARGET_BYTES) {
          break;
        }
        quality = Math.max(0.68, quality - 0.1);
        if (attempt >= 1 && blob && blob.size > SAFE_DIRECT_TARGET_BYTES) {
          targetW = Math.max(1024, Math.round(targetW * 0.8));
          targetH = Math.max(512, Math.round(targetH * 0.8));
        }
      }

      if (!blob || blob.size >= file.size) {
        return file;
      }

      const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
      return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}

async function uploadDirectToCloudinary(
  file: File,
  folder: string
): Promise<{ url: string | null; error: string | null; canFallbackToProxy: boolean }> {
  try {
    const token = getToken();
    const signRes = await fetch("/api/cloudinary/sign", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ folder }),
    });
    const signJson = (await signRes.json().catch(() => null)) as {
      success?: boolean;
      cloudName?: string;
      apiKey?: string;
      folder?: string;
      timestamp?: number;
      signature?: string;
      error?: string;
    } | null;

    if (!signRes.ok || !signJson?.success || !signJson.cloudName || !signJson.apiKey || !signJson.signature) {
      return {
        url: null,
        error: signJson?.error || "Failed to initialize direct cloud upload.",
        canFallbackToProxy: signRes.status === 404,
      };
    }

    const uploadBody = new FormData();
    uploadBody.append("file", file);
    uploadBody.append("api_key", signJson.apiKey);
    uploadBody.append("timestamp", String(signJson.timestamp));
    uploadBody.append("folder", signJson.folder || folder);
    uploadBody.append("signature", signJson.signature);

    const cldRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signJson.cloudName)}/image/upload`,
      {
        method: "POST",
        body: uploadBody,
      }
    );

    const cldJson = (await cldRes.json().catch(() => null)) as {
      secure_url?: string;
      error?: { message?: string };
    } | null;

    if (!cldRes.ok || !cldJson?.secure_url) {
      return {
        url: null,
        error: cldJson?.error?.message || `Cloudinary upload failed (HTTP ${cldRes.status}).`,
        canFallbackToProxy: false,
      };
    }

    return {
      url: addAutoOptimizationTransform(
        cldJson.secure_url,
        file.name || "image",
        (file.type || "").toLowerCase(),
        folder
      ),
      error: null,
      canFallbackToProxy: false,
    };
  } catch (err) {
    return {
      url: null,
      error: err instanceof Error ? err.message : "Direct Cloudinary upload failed.",
      canFallbackToProxy: true,
    };
  }
}

export async function uploadToCloudinary(
  file: File,
  folder: string = "photos",
  scope: "admin" | "contact" = "admin"
): Promise<{ url: string | null; error: string | null }> {
  try {
    if (scope === "contact") {
      const validationError = validateContactImageFile(file);
      if (validationError) {
        return { url: null, error: validationError };
      }
    }

    const preparedFile = scope === "admin" ? await prepareUploadFile(file, folder) : file;

    if (scope === "admin" && preparedFile.size > ADMIN_MAX_IMAGE_BYTES) {
      const sizeMb = (preparedFile.size / (1024 * 1024)).toFixed(1);
      return {
        url: null,
        error: `Image is ${sizeMb} MB, which exceeds the 10 MB Cloudinary upload limit.`,
      };
    }

    // For admin uploads, prefer signed direct upload to Cloudinary so files > 4.5 MB
    // (common for 360° panoramas) never hit serverless API body size limits.
    if (scope === "admin") {
      const direct = await uploadDirectToCloudinary(preparedFile, folder);
      if (direct.url) {
        return { url: direct.url, error: null };
      }
      if (!direct.canFallbackToProxy || preparedFile.size > VERCEL_SAFE_PROXY_BYTES) {
        return {
          url: null,
          error: direct.error || "Failed to upload image to Cloudinary.",
        };
      }
    }

    const body = new FormData();
    body.append("file", preparedFile);
    body.append("folder", folder);
    body.append("scope", scope);

    const token = scope === "admin" ? getToken() : null;
    const response = await fetch("/api/cloudinary/upload", {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body,
    });

    const json = (await response.json().catch(() => null)) as
      | { success?: boolean; url?: string; error?: string }
      | null;

    if (!response.ok || !json?.success || !json.url) {
      return {
        url: null,
        error:
          json?.error ||
          (response.status === 413
            ? "Image file is too large for server proxy upload. Please try a smaller image."
            : `Failed to upload image to Cloudinary (HTTP ${response.status}).`),
      };
    }

    return { url: json.url, error: null };
  } catch (err) {
    return {
      url: null,
      error: err instanceof Error ? err.message : "Failed to upload image to Cloudinary.",
    };
  }
}
