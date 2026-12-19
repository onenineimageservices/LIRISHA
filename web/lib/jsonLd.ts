/**
 * Serialize JSON-LD for inline <script> embedding. Escaping "<" (and ">",
 * "&", U+2028/U+2029) prevents CMS-controlled text such as "</script>"
 * from breaking out of the script element.
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
