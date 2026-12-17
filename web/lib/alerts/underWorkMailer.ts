import nodemailer from "nodemailer";

export const DEFAULT_ALERT_RECIPIENT = "karthikrajay.cc@gmail.com";

export type UnderWorkTriggerSource =
  | "ssr_gate"
  | "client_gate"
  | "image_load_error"
  | "error_boundary"
  | "cloud_health_check"
  | "dropbox_gallery";

export interface BackendCheckDiagnostic {
  ok: boolean;
  endpoint?: string;
  status?: number | string;
  error?: string;
  latencyMs?: number;
}

export interface FailedCloudImage {
  url: string;
  reason: string;
  status?: number;
}

export interface CloudCheckDiagnostic {
  ok: boolean;
  totalChecked?: number;
  failedUrls?: FailedCloudImage[];
  nonCloudUrls?: string[];
  cloudinaryBlocked?: boolean;
  error?: string;
}

export interface ClientContextDiagnostic {
  userAgent?: string;
  referrer?: string;
  viewport?: string;
  ip?: string;
}

export interface UnderWorkAlertInput {
  route: string;
  fullUrl?: string;
  triggerSource: UnderWorkTriggerSource;
  reasonCode: string;
  errorCode?: string;
  message: string;
  backendCheck?: BackendCheckDiagnostic;
  cloudCheck?: CloudCheckDiagnostic;
  clientContext?: ClientContextDiagnostic;
  extra?: Record<string, unknown>;
  bypassCooldown?: boolean;
}

export interface UnderWorkAlertRecord {
  alertId: string;
  timestamp: string;
  istTimestamp: string;
  recipient: string;
  environment: string;
  route: string;
  fullUrl: string;
  triggerSource: UnderWorkTriggerSource;
  reasonCode: string;
  errorCode: string;
  message: string;
  suppressedSinceLastAlert: number;
  backendCheck: BackendCheckDiagnostic;
  cloudCheck: CloudCheckDiagnostic;
  clientContext: ClientContextDiagnostic;
  extra: Record<string, unknown>;
}

export interface UnderWorkDispatchResult {
  ok: boolean;
  dispatched: boolean;
  deduplicated?: boolean;
  rateLimited?: boolean;
  transport?: string;
  alertId: string;
  recipient: string;
  error?: string;
}

interface CooldownEntry {
  lastSentAt: number;
  suppressedCount: number;
}

const DEFAULT_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes per signature
const DEFAULT_MAX_PER_HOUR = 30;
const HOUR_MS = 60 * 60 * 1000;

const cooldownMap = new Map<string, CooldownEntry>();
let hourlyWindowTimestamps: number[] = [];

export function resetAlertCooldownsForTest(): void {
  cooldownMap.clear();
  hourlyWindowTimestamps = [];
}

function generateAlertId(): string {
  const now = new Date();
  const datePart = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, "0"),
    String(now.getUTCDate()).padStart(2, "0"),
  ].join("");
  const randPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `UW-${datePart}-${randPart}`;
}

function formatIstTimestamp(date: Date): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "medium",
      hour12: true,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

function sanitizeText(value: unknown, maxLen: number = 1000): string {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildSignature(input: UnderWorkAlertInput): string {
  const firstFailedUrl =
    input.cloudCheck?.failedUrls?.[0]?.url ||
    input.cloudCheck?.nonCloudUrls?.[0] ||
    input.backendCheck?.endpoint ||
    "";
  return `${input.reasonCode}::${input.route}::${firstFailedUrl.slice(0, 120)}`;
}

export function buildUnderWorkAlertRecord(
  input: UnderWorkAlertInput,
  suppressedSinceLastAlert: number = 0
): UnderWorkAlertRecord {
  const now = new Date();
  const recipient = (
    process.env.UNDERWORK_ALERT_EMAIL || DEFAULT_ALERT_RECIPIENT
  ).trim();

  return {
    alertId: generateAlertId(),
    timestamp: now.toISOString(),
    istTimestamp: formatIstTimestamp(now),
    recipient,
    environment:
      process.env.VERCEL_ENV || process.env.NODE_ENV || "production",
    route: sanitizeText(input.route || "/", 300),
    fullUrl: sanitizeText(input.fullUrl || input.route || "/", 600),
    triggerSource: input.triggerSource,
    reasonCode: sanitizeText(input.reasonCode || "UNDER_WORK", 80),
    errorCode: sanitizeText(
      input.errorCode || input.reasonCode || "UNDER_WORK",
      80
    ),
    message: sanitizeText(
      input.message || "Strict cloud/backend check failed.",
      1200
    ),
    suppressedSinceLastAlert,
    backendCheck: input.backendCheck || { ok: true },
    cloudCheck: input.cloudCheck || { ok: true },
    clientContext: input.clientContext || {},
    extra: input.extra || {},
  };
}

function renderEmailContent(record: UnderWorkAlertRecord): {
  subject: string;
  text: string;
  html: string;
} {
  const subject = `[LIRISHA ALERT] Under Work Screen — ${record.reasonCode} on ${record.route}`;
  const jsonPayload = JSON.stringify(record, null, 2);

  const failedImagesLines = [
    ...(record.cloudCheck.failedUrls || []).map(
      (f) => `  - [FAILED ${f.status ?? "ERR"}] ${f.url} (${f.reason})`
    ),
    ...(record.cloudCheck.nonCloudUrls || []).map(
      (u) => `  - [NON-CLOUD URL] ${u}`
    ),
  ];

  const text = [
    "LIRISHA / One Nine — Under Work Screen Triggered",
    "=================================================",
    `Alert ID: ${record.alertId}`,
    `Time (IST): ${record.istTimestamp}`,
    `Time (UTC): ${record.timestamp}`,
    `Environment: ${record.environment}`,
    `Route: ${record.route}`,
    `Full URL: ${record.fullUrl}`,
    `Trigger Source: ${record.triggerSource}`,
    `Reason Code: ${record.reasonCode}`,
    `Error Code: ${record.errorCode}`,
    `Message: ${record.message}`,
    record.suppressedSinceLastAlert > 0
      ? `Suppressed Duplicates Since Last Email: ${record.suppressedSinceLastAlert}`
      : "",
    "",
    "--- Backend Check ---",
    `OK: ${record.backendCheck.ok}`,
    record.backendCheck.endpoint
      ? `Endpoint: ${record.backendCheck.endpoint}`
      : "",
    record.backendCheck.status !== undefined
      ? `Status: ${record.backendCheck.status}`
      : "",
    record.backendCheck.error ? `Error: ${record.backendCheck.error}` : "",
    "",
    "--- Cloud Images Check ---",
    `OK: ${record.cloudCheck.ok}`,
    `Checked Count: ${record.cloudCheck.totalChecked ?? 0}`,
    `Cloudinary Blocked: ${Boolean(record.cloudCheck.cloudinaryBlocked)}`,
    record.cloudCheck.error ? `Error: ${record.cloudCheck.error}` : "",
    ...(failedImagesLines.length > 0
      ? ["Failed / Non-Cloud URLs:", ...failedImagesLines]
      : []),
    "",
    "--- Full JSON Payload ---",
    jsonPayload,
  ]
    .filter(Boolean)
    .join("\n");

  const row = (label: string, val: string) =>
    `<tr>` +
    `<td style="padding:8px 12px;border:1px solid #E2DAE6;background:#FAF8FB;font-weight:700;color:#331638;width:32%;vertical-align:top;">${escapeHtml(label)}</td>` +
    `<td style="padding:8px 12px;border:1px solid #E2DAE6;color:#1B0B1E;word-break:break-word;vertical-align:top;">${escapeHtml(val || "-")}</td>` +
    `</tr>`;

  const html = `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;color:#1B0B1E;border:1px solid #E2DAE6;border-radius:14px;overflow:hidden;">
  <div style="background:#331638;color:#FFFFFF;padding:20px 24px;">
    <div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#FDE68A;font-weight:bold;">Under Work Alert // ${escapeHtml(record.reasonCode)}</div>
    <h2 style="margin:6px 0 0;font-size:20px;">Visitor saw Under Work screen on ${escapeHtml(record.route)}</h2>
  </div>
  <div style="padding:20px 24px;background:#FFFFFF;">
    <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#493B4E;">
      ${escapeHtml(record.message)}
    </p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:18px;">
      ${row("Alert ID", record.alertId)}
      ${row("Time (IST)", record.istTimestamp)}
      ${row("Environment", record.environment)}
      ${row("Route", record.route)}
      ${row("Full URL", record.fullUrl)}
      ${row("Trigger Source", record.triggerSource)}
      ${row("Reason / Error Code", `${record.reasonCode} (${record.errorCode})`)}
      ${row("Backend Check", record.backendCheck.ok ? "OK" : `FAILED — ${record.backendCheck.error || record.backendCheck.status || "Error"} (${record.backendCheck.endpoint || "API"})`)}
      ${row("Cloud Image Check", record.cloudCheck.ok ? `OK (${record.cloudCheck.totalChecked ?? 0} checked)` : `FAILED — ${record.cloudCheck.error || `${(record.cloudCheck.failedUrls || []).length} failed, ${(record.cloudCheck.nonCloudUrls || []).length} non-cloud`}`)}
      ${record.suppressedSinceLastAlert > 0 ? row("Duplicates Suppressed", String(record.suppressedSinceLastAlert)) : ""}
    </table>
    <div style="font-size:12px;font-weight:bold;color:#331638;margin-bottom:6px;">Diagnostic Payload (JSON)</div>
    <pre style="margin:0;padding:12px;background:#160819;color:#E9D5FF;border-radius:10px;font-size:11.5px;line-height:1.45;overflow-x:auto;white-space:pre-wrap;word-break:break-word;">${escapeHtml(jsonPayload)}</pre>
  </div>
</div>`;

  return { subject, text, html };
}

async function sendViaSmtp(
  record: UnderWorkAlertRecord,
  content: { subject: string; text: string; html: string }
): Promise<string | null> {
  const smtpUser = (
    process.env.SMTP_USER ||
    process.env.GMAIL_SMTP_USER ||
    ""
  ).trim();
  const smtpPass = (
    process.env.SMTP_PASS ||
    process.env.GMAIL_SMTP_APP_PASSWORD ||
    ""
  ).trim();

  if (!smtpUser || !smtpPass) {
    return null;
  }

  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === "true"
    : port === 465;
  const from = (
    process.env.SMTP_FROM || `"LIRISHA Alert Monitor" <${smtpUser}>`
  ).trim();

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  await transporter.sendMail({
    from,
    to: record.recipient,
    subject: content.subject,
    text: content.text,
    html: content.html,
  });

  return "gmail_smtp";
}

async function sendViaAppsScriptWebhook(
  record: UnderWorkAlertRecord,
  content: { subject: string; text: string; html: string }
): Promise<string | null> {
  const webhookUrl = (
    process.env.UNDERWORK_ALERT_WEBHOOK_URL ||
    process.env.ALERT_WEBHOOK_URL ||
    ""
  ).trim();
  if (!webhookUrl) return null;

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "under_work_alert",
      secret: (
        process.env.UNDERWORK_ALERT_WEBHOOK_SECRET ||
        process.env.GOOGLE_SHEET_WEBHOOK_SECRET ||
        ""
      ).trim(),
      to: record.recipient,
      subject: content.subject,
      text: content.text,
      html: content.html,
      payload: record,
    }),
    redirect: "follow",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    throw new Error(`Apps Script alert webhook returned HTTP ${res.status}`);
  }
  return "apps_script_webhook";
}

async function sendViaWeb3Forms(
  record: UnderWorkAlertRecord,
  content: { subject: string; text: string }
): Promise<string | null> {
  const accessKey = (process.env.WEB3FORMS_ACCESS_KEY || "").trim();
  if (!accessKey) return null;

  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      access_key: accessKey,
      subject: content.subject,
      from_name: "LIRISHA Under Work Monitor",
      email: record.recipient,
      message: content.text,
    }),
    signal: AbortSignal.timeout(10_000),
  });

  const data = (await res.json().catch(() => null)) as
    | { success?: boolean; message?: string }
    | null;

  if (!res.ok || !data?.success) {
    throw new Error(data?.message || `Web3Forms returned HTTP ${res.status}`);
  }
  return "web3forms";
}

async function sendViaFormSubmit(
  record: UnderWorkAlertRecord,
  content: { subject: string; text: string }
): Promise<string | null> {
  if (process.env.ENABLE_FORMSUBMIT_FALLBACK === "false") {
    return null;
  }

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.onenineimageservices.com";

  const res = await fetch(
    `https://formsubmit.co/ajax/${encodeURIComponent(record.recipient)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: origin,
        Referer: `${origin}${record.route}`,
      },
      body: JSON.stringify({
        _subject: content.subject,
        _template: "table",
        _captcha: "false",
        alertId: record.alertId,
        route: record.route,
        reasonCode: record.reasonCode,
        triggerSource: record.triggerSource,
        message: record.message,
        payload: JSON.stringify(record),
      }),
      signal: AbortSignal.timeout(10_000),
    }
  );

  const data = (await res.json().catch(() => null)) as
    | { success?: string | boolean; message?: string }
    | null;
  const ok =
    res.ok &&
    (data?.success === true ||
      data?.success === "true" ||
      String(data?.message || "").toLowerCase().includes("activate"));

  if (!ok) {
    throw new Error(
      data?.message || `FormSubmit returned HTTP ${res.status}`
    );
  }
  return "formsubmit";
}

export async function sendUnderWorkAlert(
  input: UnderWorkAlertInput
): Promise<UnderWorkDispatchResult> {
  const now = Date.now();
  const cooldownMs = Number(
    process.env.UNDERWORK_ALERT_COOLDOWN_MS ?? DEFAULT_COOLDOWN_MS
  );
  const maxPerHour = Number(
    process.env.UNDERWORK_ALERT_MAX_PER_HOUR ?? DEFAULT_MAX_PER_HOUR
  );
  const signature = buildSignature(input);

  let suppressedCount = 0;
  if (!input.bypassCooldown) {
    const existing = cooldownMap.get(signature);
    if (existing && now - existing.lastSentAt < cooldownMs) {
      existing.suppressedCount += 1;
      const skippedRecord = buildUnderWorkAlertRecord(
        input,
        existing.suppressedCount
      );
      return {
        ok: true,
        dispatched: false,
        deduplicated: true,
        alertId: skippedRecord.alertId,
        recipient: skippedRecord.recipient,
      };
    }
    if (existing) {
      suppressedCount = existing.suppressedCount;
    }

    hourlyWindowTimestamps = hourlyWindowTimestamps.filter(
      (ts) => now - ts < HOUR_MS
    );
    if (hourlyWindowTimestamps.length >= maxPerHour) {
      const cappedRecord = buildUnderWorkAlertRecord(input, suppressedCount);
      return {
        ok: true,
        dispatched: false,
        rateLimited: true,
        alertId: cappedRecord.alertId,
        recipient: cappedRecord.recipient,
      };
    }
  }

  const record = buildUnderWorkAlertRecord(input, suppressedCount);
  const content = renderEmailContent(record);

  const transports = [
    () => sendViaSmtp(record, content),
    () => sendViaAppsScriptWebhook(record, content),
    () => sendViaWeb3Forms(record, content),
    () => sendViaFormSubmit(record, content),
  ];

  const errors: string[] = [];
  for (const attempt of transports) {
    try {
      const usedTransport = await attempt();
      if (usedTransport) {
        cooldownMap.set(signature, { lastSentAt: now, suppressedCount: 0 });
        hourlyWindowTimestamps.push(now);
        return {
          ok: true,
          dispatched: true,
          transport: usedTransport,
          alertId: record.alertId,
          recipient: record.recipient,
        };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(msg);
      console.error("[underWorkMailer] Transport error:", msg);
    }
  }

  return {
    ok: false,
    dispatched: false,
    alertId: record.alertId,
    recipient: record.recipient,
    error:
      errors.length > 0
        ? errors.join(" | ")
        : "No free email transport succeeded. Configure SMTP_USER + SMTP_PASS (Gmail App Password) in server env.",
  };
}
