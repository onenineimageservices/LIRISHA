export const CONTACT_MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ADMIN_MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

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
    } else if (file.size > ADMIN_MAX_IMAGE_BYTES) {
      return { url: null, error: "Image exceeds the 10 MB Cloudinary upload limit." };
    }

    const body = new FormData();
    body.append("file", file);
    body.append("folder", folder);
    body.append("scope", scope);

    const response = await fetch("/api/cloudinary/upload", {
      method: "POST",
      body,
    });

    const json = (await response.json().catch(() => null)) as
      | { success?: boolean; url?: string; error?: string }
      | null;

    if (!response.ok || !json?.success || !json.url) {
      return {
        url: null,
        error: json?.error || "Failed to upload image to Cloudinary.",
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
