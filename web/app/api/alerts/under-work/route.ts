import { NextRequest, NextResponse } from "next/server";
import {
  sendUnderWorkAlert,
  UnderWorkAlertInput,
  UnderWorkTriggerSource,
} from "@/lib/alerts/underWorkMailer";

const ALLOWED_SOURCES = new Set<UnderWorkTriggerSource>([
  "ssr_gate",
  "client_gate",
  "image_load_error",
  "error_boundary",
  "cloud_health_check",
  "dropbox_gallery",
]);

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as
      | Partial<UnderWorkAlertInput>
      | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const triggerSource: UnderWorkTriggerSource =
      body.triggerSource && ALLOWED_SOURCES.has(body.triggerSource)
        ? body.triggerSource
        : "client_gate";

    const forwardedFor = request.headers.get("x-forwarded-for") || "";
    const clientIp = forwardedFor.split(",")[0]?.trim() || "";

    const result = await sendUnderWorkAlert({
      route: String(body.route || "/"),
      fullUrl: body.fullUrl ? String(body.fullUrl) : undefined,
      triggerSource,
      reasonCode: String(body.reasonCode || "UNDER_WORK"),
      errorCode: body.errorCode ? String(body.errorCode) : undefined,
      message: String(
        body.message || "Strict cloud image or backend data verification failed."
      ),
      backendCheck: body.backendCheck,
      cloudCheck: body.cloudCheck,
      clientContext: {
        userAgent:
          body.clientContext?.userAgent ||
          request.headers.get("user-agent") ||
          undefined,
        referrer:
          body.clientContext?.referrer ||
          request.headers.get("referer") ||
          undefined,
        viewport: body.clientContext?.viewport,
        ip: clientIp || undefined,
      },
      extra: body.extra,
    });

    return NextResponse.json(result, {
      status: result.ok ? 200 : 502,
    });
  } catch (err) {
    console.error("[api/alerts/under-work] Unexpected error:", err);
    return NextResponse.json(
      {
        ok: false,
        dispatched: false,
        error:
          err instanceof Error ? err.message : "Failed to dispatch alert email.",
      },
      { status: 500 }
    );
  }
}
