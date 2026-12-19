const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function loadTsModule(relPath, extraMocks = {}, cache = new Map()) {
  const fullPath = path.resolve(__dirname, "..", relPath);
  if (cache.has(fullPath)) return cache.get(fullPath).exports;

  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });

  const mod = { exports: {} };
  cache.set(fullPath, mod);

  const customRequire = (specifier) => {
    if (specifier in extraMocks) return extraMocks[specifier];
    let resolved = specifier;
    if (specifier.startsWith("@/")) {
      resolved = path.resolve(__dirname, "..", specifier.slice(2));
    } else if (specifier.startsWith(".")) {
      resolved = path.resolve(path.dirname(fullPath), specifier);
    } else {
      return require(specifier);
    }
    for (const candidate of [
      resolved,
      `${resolved}.ts`,
      `${resolved}.tsx`,
      path.join(resolved, "index.ts"),
    ]) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const rel = path.relative(path.resolve(__dirname, ".."), candidate);
        return loadTsModule(rel, extraMocks, cache);
      }
    }
    return require(specifier);
  };

  const fn = new Function(
    "exports",
    "require",
    "module",
    "__filename",
    "__dirname",
    outputText
  );
  fn(mod.exports, customRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

const validator = loadTsModule("lib/strict/freshDataValidator.ts");
const { COMPANY_FACTS } = loadTsModule("constants/companyFacts.ts");

test("findLegacyViolations detects every category of old data", () => {
  const cases = [
    ["SmartPHOTOeditors studio", "legacy_brand_smartphoto"],
    ["Smart Photo Edits map", "legacy_brand_smartphoto"],
    ["SmartPHOTOeditors (SPE) provides", "legacy_brand_spe_acronym"],
    ["Production Boilerplate Template © 2026", "legacy_brand_boilerplate"],
    ["https://www.smartphotoeditors.com/foo", "legacy_domain_smartphoto"],
    ["info@imageeditingagency.com", "legacy_domain_imageeditingagency"],
    ["info@smartphotoeditors.com", "legacy_email"],
    ["1-855-695-6028", "legacy_phone_formatted"],
    ["1-855-924-0830", "legacy_phone_formatted"],
    ["18557291549", "legacy_phone_formatted"],
    ["116 Village Blvd, Suite 220, Princeton, NJ 08540", "legacy_address_usa"],
    ["No.6, Banaswadi Main Road, Dodda Banaswadi, Bangalore - 560 043", "legacy_address_bangalore_old"],
    ["Aeon Towers, J.P. Laurel Avenue, Bajada, Davao 8000", "legacy_address_philippines"],
    ["/images/SPE-logo.svg", "legacy_asset_logo"],
    ["with over 200 professional editors", "legacy_metric_200_editors"],
    ["serving clients globally since 2010", "legacy_metric_since_2010"],
    ["Â© 2026 One Nine", "legacy_mojibake_copyright"],
  ];

  for (const [sample, expectedRule] of cases) {
    const violations = validator.findLegacyViolations(sample);
    assert.ok(
      violations.some((v) => v.rule === expectedRule),
      `Expected "${sample}" to trigger ${expectedRule}, got: ${JSON.stringify(violations)}`
    );
  }

  // Canonical fresh data must pass with zero violations
  assert.deepEqual(
    validator.findLegacyViolations(
      `${COMPANY_FACTS.brandName} | ${COMPANY_FACTS.contact.email} | ${COMPANY_FACTS.contact.phone} | ${COMPANY_FACTS.contact.headquarters.address}`
    ),
    []
  );
});

test("sanitizeSiteSettings strictly rejects old DB/cache footer data and replaces with COMPANY_FACTS", () => {
  const dirty = {
    site_name: { value: "SmartPHOTOeditors" },
    site_logo: { value: "/images/SPE-logo.svg" },
    site_footer_logo: { value: "/images/SPE-logo.svg" },
    contact_phone: { value: "1-855-695-6028" },
    contact_email: { value: "info@smartphotoeditors.com" },
    footer_copyright: { value: "Â© 2024 www.smartphotoeditors.com | All Rights Reserved." },
    footer_brand_desc: { value: "SmartPHOTOeditors has over 200 professional editors since 2010." },
    footer_address_usa: { value: "116 Village Blvd, Suite 220, Princeton, NJ 08540" },
    footer_address_india: { value: "No.6, Banaswadi Main Road, Dodda Banaswadi, Bangalore - 560 043" },
    footer_address_philippines: { value: "Aeon Towers, J.P. Laurel Avenue, Bajada, Davao 8000" },
    footer_locations_json: {
      value: JSON.stringify([
        { id: "loc-usa", title: "USA", address: "116 Village Blvd, Suite 220, Princeton, NJ 08540" },
        { id: "loc-india", title: "India", address: "No.6, Banaswadi Main Road, Dodda Banaswadi, Bangalore - 560 043" },
        { id: "loc-phil", title: "Philippines", address: "Aeon Towers, J.P. Laurel Avenue, Bajada, Davao 8000" },
      ]),
    },
    footer_social_facebook: { value: "https://www.facebook.com/SmartPHOTOeditors/" },
    footer_social_instagram: { value: "https://www.instagram.com/onenineimageservices/" },
  };

  const { clean, rejectedKeys } = validator.sanitizeSiteSettings(dirty);

  assert.equal(clean.site_name.value, COMPANY_FACTS.brandName);
  assert.equal(clean.site_logo.value, "/images/onenine-logo-dark.png");
  assert.equal(clean.site_footer_logo.value, "/images/logo-white.png");
  assert.equal(clean.contact_phone.value, COMPANY_FACTS.contact.phone);
  assert.equal(clean.contact_email.value, COMPANY_FACTS.contact.email);
  assert.equal(clean.footer_address_usa, undefined);
  assert.equal(clean.footer_address_india, undefined);
  assert.equal(clean.footer_address_philippines, undefined);
  assert.equal(clean.footer_social_facebook.value, "");
  assert.equal(clean.footer_social_instagram.value, "https://www.instagram.com/onenineimageservices/");
  assert.ok(!clean.footer_brand_desc.value.includes("200"));
  assert.ok(!clean.footer_copyright.value.includes("Â©"));

  const locs = JSON.parse(clean.footer_locations_json.value);
  assert.equal(locs.length, 1);
  assert.equal(locs[0].address, COMPANY_FACTS.contact.headquarters.address);
  assert.ok(rejectedKeys.includes("footer_locations_json"));
  assert.ok(rejectedKeys.includes("contact_phone"));
  assert.ok(rejectedKeys.includes("contact_email"));
});

test("sanitizeFooterLinks removes excluded routes and legacy links", () => {
  const raw = JSON.stringify([
    { id: "1", label: "All Services", url: "/services" },
    { id: "2", label: "Blog", url: "/blog" },
    { id: "3", label: "SmartPHOTOeditors Home", url: "https://www.smartphotoeditors.com/" },
    { id: "4", label: "XSS", url: "javascript:alert(1)" },
    { id: "5", label: "Contact Us", url: "/contact-us" },
  ]);

  const result = validator.sanitizeFooterLinks(raw, []);
  assert.deepEqual(
    result.map((x) => x.url),
    ["/services", "/contact-us"]
  );
});

test("validateSettingsForSave blocks saving old data and assertNoLegacyData throws", () => {
  const bad = validator.validateSettingsForSave({
    contact_phone: "1-855-924-0830",
    contact_email: "info@onenineimageservices.com",
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.violations.length >= 1);

  const good = validator.validateSettingsForSave({
    contact_phone: COMPANY_FACTS.contact.phone,
    contact_email: COMPANY_FACTS.contact.email,
    footer_locations_json: JSON.stringify([COMPANY_FACTS.contact.headquarters]),
  });
  assert.equal(good.ok, true);

  assert.throws(() => validator.assertNoLegacyData({ phone: "1-855-695-6028" }, "footer"));
});

test("sanitizePageContent cleans legacy map embeds, phone, email, and brand claims", () => {
  const dirtyPage = {
    slug: "contact-us",
    title: "Contact SmartPHOTOeditors",
    hero: { tagline: "Over 200 professional editors since 2010" },
    sections: [
      {
        type: "contact_info",
        phone: "1-855-695-6028",
        email: "info@smartphotoeditors.com",
        mapEmbedUrl:
          "https://www.google.com/maps/embed?pb=!1m14!1m8!1s0x3bae114392e8f37f!2sSmart%20Photo%20Edits!",
        locations: [
          { id: "loc-usa", title: "USA", address: "116 Village Blvd, Suite 220, Princeton, NJ 08540" },
        ],
      },
    ],
  };

  const clean = validator.sanitizePageContent(dirtyPage);
  assert.ok(clean.title.includes(COMPANY_FACTS.brandName));
  assert.ok(!clean.hero.tagline.includes("2010"));
  assert.equal(clean.sections[0].phone, COMPANY_FACTS.contact.phone);
  assert.equal(clean.sections[0].email, COMPANY_FACTS.contact.email);
  assert.equal(clean.sections[0].mapEmbedUrl, validator.OFFICIAL_GOOGLE_MAPS_EMBED);
  assert.equal(clean.sections[0].locations[0].address, COMPANY_FACTS.contact.headquarters.address);
});
