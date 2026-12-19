/**
 * Build-time & CI Strict Fresh-Data Validator.
 *
 * Scans active website source files (components, app, context, constants, lib)
 * and backend settings/migrations for forbidden legacy/old data (SmartPHOTOeditors,
 * old toll-free phones, old emails, old USA/Banaswadi/Philippines addresses,
 * SPE logos, outdated metrics, mojibake, boilerplate text).
 *
 * Exits with code 1 if ANY violation is found so old data cannot ship.
 *
 * Usage:
 *   npm run validate:fresh
 */
const fs = require("node:fs");
const path = require("node:path");

const WEB_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(WEB_ROOT, "..");

const SCAN_DIRS = [
  path.join(WEB_ROOT, "app"),
  path.join(WEB_ROOT, "components"),
  path.join(WEB_ROOT, "context"),
  path.join(WEB_ROOT, "constants"),
  path.join(WEB_ROOT, "lib"),
  path.join(REPO_ROOT, "api", "app", "routes"),
  path.join(REPO_ROOT, "api", "migrations"),
];

const IGNORE_FILES = new Set([
  path.resolve(WEB_ROOT, "lib", "strict", "freshDataValidator.ts"),
  path.resolve(REPO_ROOT, "api", "app", "utils", "fresh_data_validator.py"),
  path.resolve(REPO_ROOT, "api", "migrations", "007_purge_legacy_settings.sql"),
  path.resolve(WEB_ROOT, "lib", "strict", "strictContentGuard.ts"),
  path.resolve(WEB_ROOT, "lib", "seo.ts"),
  path.resolve(WEB_ROOT, "lib", "portfolio360.ts"),
  path.resolve(WEB_ROOT, "lib", "alerts", "underWorkMailer.ts"),
  path.resolve(WEB_ROOT, "lib", "api", "client.ts"),
  path.resolve(WEB_ROOT, "lib", "supabase", "client.ts"),
  path.resolve(WEB_ROOT, "constants", "config.ts"),
  path.resolve(WEB_ROOT, "components", "smartphoto", "CounterSection.tsx"),
]);

const EXT_RE = /\.(ts|tsx|js|jsx|mjs|py|sql)$/;

const RULES = [
  {
    id: "legacy_brand_smartphoto",
    pattern:
      /(?:\b(?:SmartPHOTOeditors|SmartPhotoEditors|Smart\s*Photo\s*Editors|Smart\s*Photo\s*Edits|smartphotoediting)\b|Smart%20Photo%20Edits)/i,
    label: "Legacy brand name",
  },
  {
    id: "legacy_brand_boilerplate",
    pattern: /Production\s+Boilerplate\s+Template/i,
    label: "Boilerplate footer text",
  },
  {
    id: "legacy_domain_imageeditingagency",
    pattern: /imageeditingagency\.com/i,
    label: "Legacy imageeditingagency.com domain",
  },
  {
    id: "legacy_email_smartphoto",
    pattern: /info\*?@smartphotoeditors\.com|sales@smartphotoeditors\.com/i,
    label: "Legacy SmartPHOTOeditors email",
  },
  {
    id: "legacy_phone_us_tollfree",
    pattern:
      /(?:\+?1[-\s.]?)?855[-\s.]?(?:695[-\s.]?6028|924[-\s.]?0830|729[-\s.]?1549)|1855(?:6956028|9240830|7291549)/i,
    label: "Legacy US toll-free phone number",
  },
  {
    id: "legacy_address_usa",
    pattern: /116\s+Village\s+Blvd|Princeton,\s*NJ\s*08540/i,
    label: "Legacy Princeton NJ USA address",
  },
  {
    id: "legacy_address_banaswadi",
    pattern: /Dodda\s+Banaswadi|Banaswadi\s+Main\s+Road|560\s*043/i,
    label: "Legacy Banaswadi Bangalore address (560043)",
  },
  {
    id: "legacy_address_philippines",
    pattern: /Aeon\s+Towers|J\.?P\.?\s*Laurel\s+Avenue|Bajada,\s*Davao|Davao(?:\s+City)?\s*8000/i,
    label: "Legacy Philippines (Davao) address",
  },
  {
    id: "legacy_metric_200_editors",
    pattern: /over\s+200\s+professional\s+editors/i,
    label: "Legacy 200+ editors claim (official is 50+)",
  },
  {
    id: "legacy_metric_since_2010",
    pattern: /\bsince\s+2010\b/i,
    label: "Legacy since 2010 claim",
  },
  {
    id: "legacy_mojibake_copyright",
    pattern: /Â©/,
    label: "Corrupted UTF-8 copyright symbol (Â©)",
  },
  {
    id: "legacy_footer_asset_sql",
    pattern: /'\/images\/SPE-logo\.svg'/i,
    label: "Legacy SPE-logo.svg seed",
  },
];

// Files allowed to have regex sanitization checks referencing old filenames (not literal display strings)
const REGEX_GUARD_LINE_RE = /!\/.*(?:lirisha|SPE-logo|camera-logo).*\/i\.test/;

function collectFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next" || entry.name === "__pycache__") {
        continue;
      }
      collectFiles(full, out);
    } else if (EXT_RE.test(entry.name)) {
      out.push(path.resolve(full));
    }
  }
  return out;
}

function main() {
  const violations = [];
  const files = SCAN_DIRS.flatMap((d) => collectFiles(d));

  for (const file of files) {
    if (IGNORE_FILES.has(file)) continue;
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split(/\r?\n/);

    lines.forEach((line, idx) => {
      if (REGEX_GUARD_LINE_RE.test(line)) return;
      for (const rule of RULES) {
        if (rule.pattern.test(line)) {
          violations.push({
            file: path.relative(REPO_ROOT, file).replace(/\\/g, "/"),
            line: idx + 1,
            rule: rule.id,
            label: rule.label,
            snippet: line.trim().slice(0, 140),
          });
        }
      }
    });
  }

  if (violations.length > 0) {
    console.error(`\n[validate:fresh] FAILED — found ${violations.length} legacy/old data violation(s):\n`);
    for (const v of violations) {
      console.error(`  ${v.file}:${v.line} [${v.rule}] ${v.label}`);
      console.error(`    > ${v.snippet}`);
    }
    console.error(
      "\nFix or remove these old values (use COMPANY_FACTS from web/constants/companyFacts.ts).\n"
    );
    process.exit(1);
  }

  console.log(`[validate:fresh] PASSED — scanned ${files.length} active files, 0 legacy data violations.`);
}

main();
