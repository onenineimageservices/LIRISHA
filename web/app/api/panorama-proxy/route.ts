import { NextRequest, NextResponse } from "next/server";

/**
 * Panorama image proxy. Only HTTPS images from the cloud hosts this site
 * actually uses (Cloudinary / Dropbox / Supabase storage, see
 * next.config.ts remotePatterns) may be proxied — this is not an open
 * SSRF/fetch proxy. Redirects are followed manually so every hop is
 * re-validated against the allowlist.
 */
const MAX_BYTES = 25 * 1024 * 1024; // 25 MB
const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 3;

function isAllowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "res.cloudinary.com" ||
    host === "dl.dropboxusercontent.com" ||
    host === "www.dropbox.com" ||
    host === "dropbox.com" ||
    host.endsWith(".supabase.co")
  );
}

function validateTarget(url: URL): boolean {
  return (
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    (url.port === "" || url.port === "443") &&
    isAllowedHost(url.hostname) &&
    !/\.svg$/i.test(url.pathname)
  );
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid url parameter" }, { status: 400 });
  }

  if (!validateTarget(targetUrl)) {
    return NextResponse.json({ error: "URL not allowed" }, { status: 403 });
  }

  try {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    let upstream: Response | null = null;
    let current = targetUrl;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      upstream = await fetch(current.toString(), {
        headers: { Accept: "image/*" },
        cache: "no-store",
        redirect: "manual",
        signal,
      });
      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get("location");
        if (!location || hop === MAX_REDIRECTS) {
          return NextResponse.json({ error: "Failed to fetch image" }, { status: 502 });
        }
        const next = new URL(location, current);
        if (!validateTarget(next)) {
          return NextResponse.json({ error: "URL not allowed" }, { status: 403 });
        }
        current = next;
        continue;
      }
      break;
    }

    if (!upstream || !upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "Failed to fetch image" }, { status: 502 });
    }

    const contentType = (upstream.headers.get("content-type") || "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    // Raster images only: never pass SVG (scriptable) through this origin.
    if (!contentType.startsWith("image/") || contentType === "image/svg+xml") {
      return NextResponse.json({ error: "Target is not an image" }, { status: 415 });
    }

    const declared = Number(upstream.headers.get("content-length") || 0);
    if (declared > MAX_BYTES) {
      return NextResponse.json({ error: "Image too large" }, { status: 413 });
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    const reader = upstream.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) {
        await reader.cancel().catch(() => {});
        return NextResponse.json({ error: "Image too large" }, { status: 413 });
      }
      chunks.push(value);
    }

    return new NextResponse(Buffer.concat(chunks), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(total),
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=3600",
        // No Access-Control-Allow-Origin: same-origin use only.
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch image" }, { status: 502 });
  }
}
