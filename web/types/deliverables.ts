export interface DeliverableFile {
  id: string;
  name: string;
  imageUrl: string;
  downloadUrl?: string;
  fileSize?: string;
  resolution?: string;
  beforeImageUrl?: string;
}

export interface ClientSharedDeliverable {
  id: string;
  clientEmail: string;
  title: string;
  category: string;
  deliveredDate: string;
  status: "Ready for Download" | "Approved" | "In Review";
  notes?: string;
  files: DeliverableFile[]; // Set of files in this project / deliverable order
  // Backward compatibility fields
  imageUrl?: string;
  downloadUrl?: string;
  fileSize?: string;
  resolution?: string;
}

export function normalizeDeliverable(d: ClientSharedDeliverable): ClientSharedDeliverable {
  const validFiles = (Array.isArray(d.files) ? d.files : []).filter(
    (f): f is DeliverableFile =>
      Boolean(f) &&
      typeof f === "object" &&
      typeof f.imageUrl === "string" &&
      f.imageUrl.trim().length > 0
  );
  const files: DeliverableFile[] =
    validFiles.length > 0
      ? validFiles
      : typeof d.imageUrl === "string" && d.imageUrl.trim().length > 0
      ? [
          {
            id: `${d.id}-f1`,
            name: `${d.title} - Main`,
            imageUrl: d.imageUrl,
            downloadUrl: d.downloadUrl || d.imageUrl,
            fileSize: d.fileSize || "10.0 MB",
            resolution: d.resolution || "Full High-Res",
          },
        ]
      : [];

  const mainImageUrl = files[0]?.imageUrl || d.imageUrl || "";
  const mainDownloadUrl = files[0]?.downloadUrl || d.downloadUrl || mainImageUrl;

  return {
    ...d,
    imageUrl: mainImageUrl,
    downloadUrl: mainDownloadUrl,
    files,
  };
}

/**
 * No demo/seed deliverables: the portal and admin editor must only ever show
 * records that came from the backend. Kept as an (empty) export so existing
 * imports keep compiling; it must never be repopulated with sample data.
 */
export const defaultSharedDeliverables: ClientSharedDeliverable[] = [];
