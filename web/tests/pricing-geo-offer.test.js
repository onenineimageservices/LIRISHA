const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function loadTsModule(relPath) {
  const fullPath = path.resolve(__dirname, "..", relPath);
  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  new Function("module", "exports", "require", outputText)(mod, mod.exports, require);
  return mod.exports;
}

const offer = loadTsModule("lib/pricingOffer.ts");
const geo = loadTsModule("lib/geoPricing.ts");

// ---------- Offer math ----------
test("percentage offer: $12.00 at 20% off = $9.60, badge 20% OFF", () => {
  const r = offer.resolveOffer({
    price: "From $12.00 / image",
    offerEnabled: true,
    offerType: "percentage",
    offerValue: 20,
    offerLabel: "Launch Offer",
  });
  assert.equal(r.valid, true);
  assert.equal(r.baseRate, 12);
  assert.equal(r.effectiveRate, 9.6);
  assert.equal(r.badgeText, "20% OFF");
  assert.equal(r.label, "Launch Offer");
});

test("dollar offer: $12.00 minus $2 = $10.00, badge $2.00 OFF", () => {
  const r = offer.resolveOffer({
    price: "From $12.00 / image",
    offerEnabled: true,
    offerType: "dollar",
    offerValue: 2,
  });
  assert.equal(r.valid, true);
  assert.equal(r.effectiveRate, 10);
  assert.equal(r.badgeText, "$2.00 OFF");
});

test("rounding: $0.25 at 10% off = $0.23 (2 decimals)", () => {
  const r = offer.resolveOffer({
    price: "From $0.25 / image",
    offerEnabled: true,
    offerType: "percentage",
    offerValue: 10,
  });
  assert.equal(r.effectiveRate, 0.23);
});

test("disabled / legacy tier: no offer, effective = base", () => {
  const legacy = offer.resolveOffer({ price: "From $0.50 / image" });
  assert.equal(legacy.enabled, false);
  assert.equal(legacy.valid, false);
  assert.equal(legacy.effectiveRate, 0.5);
  const disabled = offer.resolveOffer({
    price: "From $0.50 / image",
    offerEnabled: false,
    offerType: "percentage",
    offerValue: 50,
  });
  assert.equal(disabled.valid, false);
  assert.equal(disabled.effectiveRate, 0.5);
  assert.equal(offer.validateOffer({ price: "From $0.50 / image" }), null);
});

test("invalid offers are rejected with an error, never applied", () => {
  const cases = [
    { price: "From $12 / image", offerEnabled: true, offerType: "percentage", offerValue: 100 },
    { price: "From $12 / image", offerEnabled: true, offerType: "percentage", offerValue: 0 },
    { price: "From $12 / image", offerEnabled: true, offerType: "percentage", offerValue: -5 },
    { price: "From $12 / image", offerEnabled: true, offerType: "dollar", offerValue: 12 },
    { price: "From $12 / image", offerEnabled: true, offerType: "dollar", offerValue: 20 },
    { price: "Custom Retainer", offerEnabled: true, offerType: "percentage", offerValue: 20 },
    { price: "From $12 / image", offerEnabled: true, offerType: "percentage", offerValue: "" },
  ];
  for (const tier of cases) {
    assert.ok(offer.validateOffer(tier), JSON.stringify(tier));
    const r = offer.resolveOffer(tier);
    assert.equal(r.valid, false);
    assert.equal(r.effectiveRate, r.baseRate);
  }
});

test("calculator math with offer: $9.60 x 1000, 10% volume = $8.64/img, $8,640/mo", () => {
  const r = offer.resolveOffer({
    price: "From $12.00 / image",
    offerEnabled: true,
    offerType: "percentage",
    offerValue: 20,
  });
  const unit = r.effectiveRate * 0.9;
  assert.equal(unit.toFixed(2), "8.64");
  assert.equal(Math.round(unit * 1000), 8640);
});

// ---------- Geo gate ----------
test("geo: India hides pricing, outside + unknown show it", () => {
  assert.equal(geo.shouldShowPricing("IN"), false);
  assert.equal(geo.shouldShowPricing("in"), false);
  assert.equal(geo.shouldShowPricing("US"), true);
  assert.equal(geo.shouldShowPricing("GB"), true);
  assert.equal(geo.shouldShowPricing(null), true);
  assert.equal(geo.shouldShowPricing(undefined), true);
  assert.equal(geo.shouldShowPricing("XX"), true);
});

test("geo: country only from platform headers", () => {
  const headers = (map) => (name) => map[name] || null;
  assert.equal(
    geo.countryFromPlatformHeaders(headers({ "x-vercel-ip-country": "IN" })),
    "IN"
  );
  assert.equal(
    geo.countryFromPlatformHeaders(headers({ "cf-ipcountry": "US" })),
    "US"
  );
  assert.equal(geo.countryFromPlatformHeaders(headers({ "cf-ipcountry": "XX" })), null);
  // A browser-supplied country header is not a platform header.
  assert.equal(
    geo.countryFromPlatformHeaders(headers({ "x-geo-country": "US", "x-country": "US" })),
    null
  );
});

test("geo: pricing paths and links are recognised", () => {
  assert.equal(geo.isPricingPath("/pricing"), true);
  assert.equal(geo.isPricingPath("/pricing.php"), true);
  assert.equal(geo.isPricingPath("/pricing/"), true);
  assert.equal(geo.isPricingPath("/admin"), false);
  assert.equal(geo.isPricingPath("/services"), false);
  const links = [
    { label: "Pricing", url: "/pricing" },
    { label: "About", url: "/about-us" },
    { label: "Pricing card", link: "/pricing.php" },
  ];
  assert.deepEqual(
    geo.filterPricingLinks(links, false).map((l) => l.label),
    ["About"]
  );
  assert.equal(geo.filterPricingLinks(links, true).length, 3);
});

test("geo: private IPs are not looked up", () => {
  assert.equal(geo.isPrivateIp("127.0.0.1"), true);
  assert.equal(geo.isPrivateIp("192.168.1.5"), true);
  assert.equal(geo.isPrivateIp("10.0.0.2"), true);
  assert.equal(geo.isPrivateIp("8.8.8.8"), false);
  const headers = (map) => (name) => map[name] || null;
  assert.equal(
    geo.clientIpFromHeaders(headers({ "x-forwarded-for": "49.37.1.2, 10.0.0.1" })),
    "49.37.1.2"
  );
  assert.equal(geo.clientIpFromHeaders(headers({ "x-forwarded-for": "127.0.0.1" })), null);
});
