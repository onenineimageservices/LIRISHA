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

const calc = loadTsModule("lib/pricingOffer.ts");
const vol = (count) => calc.VOLUME_PRESETS.find((v) => v.count === count);

function breakdown(tier, count, rush = false) {
  return calc.calculatePricingBreakdown(calc.resolveOffer(tier), vol(count), rush);
}

function assertReconciles(b) {
  const sum =
    b.baseTotal - b.offerDiscountTotal - b.volumeDiscountTotal + b.rushFee;
  assert.equal(Math.round(sum * 100), Math.round(b.finalTotal * 100));
}

test("example: $15 base, 20% offer, 1000/mo, 10% volume = $10,800", () => {
  const b = breakdown(
    { price: "From $15.00 / image", offerEnabled: true, offerType: "percentage", offerValue: 20, offerLabel: "Launch Offer" },
    1000
  );
  assert.equal(b.baseTotal, 15000);
  assert.equal(b.offerDiscountTotal, 3000);
  assert.equal(b.offerDiscountPerImage, 3);
  assert.equal(b.subtotalAfterOffer, 12000);
  assert.equal(b.volumeDiscountTotal, 1200);
  assert.equal(b.rushFee, 0);
  assert.equal(b.finalTotal, 10800);
  assert.equal(b.unitRate.toFixed(2), "10.80");
  assertReconciles(b);
});

test("dollar offer: $3.00 minus $0.50, 250/mo standard = $625", () => {
  const b = breakdown(
    { price: "From $3.00 / image", offerEnabled: true, offerType: "dollar", offerValue: 0.5 },
    250
  );
  assert.equal(b.baseTotal, 750);
  assert.equal(b.offerDiscountTotal, 125);
  assert.equal(b.subtotalAfterOffer, 625);
  assert.equal(b.volumeDiscountTotal, 0);
  assert.equal(b.finalTotal, 625);
  assertReconciles(b);
});

test("no offer: offer discount is zero, volume discount still applies", () => {
  const b = breakdown({ price: "From $0.60 / image" }, 2500);
  assert.equal(b.offerValid, false);
  assert.equal(b.offerDiscountTotal, 0);
  assert.equal(b.baseTotal, 1500);
  assert.equal(b.subtotalAfterOffer, 1500);
  // 18% volume discount, final matches legacy formula round(0.60*0.82*2500)
  assert.equal(b.finalTotal, Math.round(0.6 * 0.82 * 2500));
  assertReconciles(b);
});

test("express rush: +20% after volume discount, rows reconcile", () => {
  const b = breakdown(
    { price: "From $15.00 / image", offerEnabled: true, offerType: "percentage", offerValue: 20 },
    1000,
    true
  );
  // Legacy formula: 12 * 0.9 * 1.2 * 1000 = 12,960
  assert.equal(b.finalTotal, 12960);
  assert.equal(b.volumeDiscountTotal, 1200);
  assert.equal(b.rushFee, 2160);
  assert.equal(b.unitRate.toFixed(2), "12.96");
  assertReconciles(b);
});

test("every volume tier reconciles and matches legacy final formula", () => {
  const tier = { price: "From $2.50 / image", offerEnabled: true, offerType: "percentage", offerValue: 15 };
  const effective = calc.resolveOffer(tier).effectiveRate; // 2.13 (2.125 rounds up)
  for (const preset of calc.VOLUME_PRESETS) {
    for (const rush of [false, true]) {
      const b = breakdown(tier, preset.count, rush);
      const legacy = Math.round(
        effective * (1 - preset.discount) * (rush ? 1.2 : 1) * preset.count
      );
      assert.equal(b.finalTotal, legacy, `${preset.count} rush=${rush}`);
      assertReconciles(b);
    }
  }
});

test("rounding: odd cents still reconcile to the cent", () => {
  const cases = [
    [{ price: "From $0.25 / image", offerEnabled: true, offerType: "percentage", offerValue: 10 }, 250, false],
    [{ price: "From $0.33 / image", offerEnabled: true, offerType: "percentage", offerValue: 33 }, 2500, true],
    [{ price: "From $1.99 / image", offerEnabled: true, offerType: "dollar", offerValue: 0.37 }, 5000, false],
    [{ price: "From $0.10 / image" }, 5000, true],
  ];
  for (const [tier, count, rush] of cases) {
    const b = breakdown(tier, count, rush);
    assertReconciles(b);
    assert.ok(b.finalTotal > 0);
  }
});

test("invalid offer: excluded from calculation, base price used", () => {
  const b = breakdown(
    { price: "From $12.00 / image", offerEnabled: true, offerType: "percentage", offerValue: 100 },
    1000
  );
  assert.equal(b.offerValid, false);
  assert.equal(b.offerDiscountTotal, 0);
  assert.equal(b.finalTotal, Math.round(12 * 0.9 * 1000));
  assertReconciles(b);
});

test("non-numeric tier cannot be calculated", () => {
  assert.equal(breakdown({ price: "Custom Retainer" }, 1000), null);
});

test("formatMoney: commas and cents", () => {
  assert.equal(calc.formatMoney(15000), "$15,000.00");
  assert.equal(calc.formatMoney(10.8), "$10.80");
  assert.equal(calc.formatMoney(0), "$0.00");
});
