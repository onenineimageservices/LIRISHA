import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/app/api/_lib/security";

function sanitizeFolder(raw: string): string {
  const clean = raw
    .trim()
    .replace(/[^a-zA-Z0-9/_-]/g, "_")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\/{2,}/g, "/");
  return clean || "photos";
}

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;
  try {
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

    const body = (await request.json().catch(() => ({}))) as {
      folder?: string;
    };
    const requestedFolder = sanitizeFolder(String(body?.folder || "photos"));
    const folder = `${baseFolder}/${requestedFolder}`;
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    return NextResponse.json({
      success: true,
      cloudName,
      apiKey,
      folder,
      timestamp,
      signature,
    });
  } catch (err) {
    console.error("[api/cloudinary/sign] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to prepare image upload. Please try again.",
      },
      { status: 500 }
    );
  }
}
