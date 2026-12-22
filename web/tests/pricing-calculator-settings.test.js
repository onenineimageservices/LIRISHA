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
const offerTier = {
  price: "From $15.00 / image",
  offerEnabled: true,
  offerType: "percentage",
  offerValue: 20,
  offerLabel: "Launch Offer",
};

function assertReconciles(b) {
  const sum = b.baseTotal - b.offerDiscountTotal - b.volumeDiscountTotal + b.rushFee;
  assert.equal(Math.round(sum * 100), Math.round(b.finalTotal * 100));
}

test("legacy no settings: defaults exactly reproduce previous behaviour", () => {
  const s = calc.resolveCalculatorSettings(undefined);
  assert.deepEqual(
    s.volumeOptions.map((v) => [v.count, v.discountPercent, v.label]),
    [
      [250, 0, "250 / mo"],
      [1000, 10, "1,000 / mo"],
      [2500, 18, "2,500 / mo"],
      [5000, 25, "5,000+ / mo"],
    ]
  );
  assert.equal(s.defaultVolumeId, "vol-1000");
  assert.equal(s.defaultDeliveryId, "delivery-standard");
  assert.equal(s.savingsPercent, 105);
  const vol = s.volumeOptions.find((v) => v.id === s.defaultVolumeId);
  const del = s.deliveryOptions.find((d) => d.id === s.defaultDeliveryId);
  const b = calc.calculatePricingBreakdown(calc.resolveOffer(offerTier), vol, del, s.savingsPercent);
  assert.equal(b.finalTotal, 10800);
  assert.equal(b.estimatedSavings, Math.round(10800 * 2.05) - 10800);
  assertReconciles(b);
});

test("edited volume 250 -> 300 with custom 5% discount calculates correctly", () => {
  const s = calc.resolveCalculatorSettings({
    volumeOptions: [{ id: "v300", count: 300, discountPercent: 5 }],
    deliveryOptions: [{ id: "d1", name: "24h Standard", note: "", feePercent: 0 }],
    defaultVolumeId: "v300",
    defaultDeliveryId: "d1",
    savingsPercent: 105,
  });
  const b = calc.calculatePricingBreakdown(
    calc.resolveOffer(offerTier),
    s.volumeOptions[0],
    s.deliveryOptions[0],
    s.savingsPercent
  );
  // Base 15x300=4500, offer -900, subtotal 3600, volume 5% -180, final 3420
  assert.equal(b.baseTotal, 4500);
  assert.equal(b.offerDiscountTotal, 900);
  assert.equal(b.subtotalAfterOffer, 3600);
  assert.equal(b.volumeDiscountTotal, 180);
  assert.equal(b.finalTotal, 3420);
  assert.equal(b.unitRate.toFixed(2), "11.40");
  assertReconciles(b);
});

test("custom delivery fee replaces fixed 20% rush", () => {
  const s = calc.resolveCalculatorSettings({
    volumeOptions: [{ id: "v", count: 1000, discountPercent: 10 }],
    deliveryOptions: [{ id: "fast", name: "6h Priority", note: "+35% fee", feePercent: 35 }],
    defaultVolumeId: "v",
    defaultDeliveryId: "fast",
    savingsPercent: 50,
  });
  const b = calc.calculatePricingBreakdown(
    calc.resolveOffer(offerTier),
    s.volumeOptions[0],
    s.deliveryOptions[0],
    s.savingsPercent
  );
  // 12 x 0.9 x 1.35 x 1000 = 14580; savings 50% of final
  assert.equal(b.finalTotal, 14580);
  assert.equal(b.rushFee, 3780);
  assert.equal(b.estimatedSavings, 7290);
  assertReconciles(b);
});

test("add/remove/reorder options: order preserved, defaults by stable id", () => {
  const s = calc.resolveCalculatorSettings({
    volumeOptions: [
      { id: "big", count: 5000, discountPercent: 30, labelSuffix: "+" },
      { id: "small", count: 300, discountPercent: 5 },
      { id: "mid", count: 1500, discountPercent: 12 },
    ],
    deliveryOptions: [
      { id: "express", name: "12h Express", note: "", feePercent: 20 },
      { id: "standard", name: "24h Standard", note: "", feePercent: 0 },
    ],
    defaultVolumeId: "mid",
    defaultDeliveryId: "standard",
    savingsPercent: 80,
  });
  assert.deepEqual(s.volumeOptions.map((v) => v.id), ["big", "small", "mid"]);
  assert.equal(s.volumeOptions[0].label, "5,000+ / mo");
  assert.equal(s.defaultVolumeId, "mid");
  assert.equal(s.defaultDeliveryId, "standard");
});

test("deleted default falls back to first remaining option", () => {
  const s = calc.resolveCalculatorSettings({
    volumeOptions: [{ id: "only", count: 750, discountPercent: 8 }],
    deliveryOptions: [{ id: "only-del", name: "48h Economy", note: "", feePercent: 0 }],
    defaultVolumeId: "vol-1000",
    defaultDeliveryId: "delivery-standard",
    savingsPercent: 105,
  });
  assert.equal(s.defaultVolumeId, "only");
  assert.equal(s.defaultDeliveryId, "only-del");
});

test("validation blocks bad volumes, discounts, fees, names, savings", () => {
  const base = () => JSON.parse(JSON.stringify(calc.DEFAULT_CALCULATOR_SETTINGS));
  assert.equal(calc.validateCalculatorSettings(base()), null);
  let s = base(); s.volumeOptions = [];
  assert.match(calc.validateCalculatorSettings(s), /at least one monthly volume/);
  s = base(); s.volumeOptions[0].count = 0;
  assert.match(calc.validateCalculatorSettings(s), /greater than 0/);
  s = base(); s.volumeOptions[0].count = 250.5;
  assert.match(calc.validateCalculatorSettings(s), /whole number/);
  s = base(); s.volumeOptions[1].count = 250;
  assert.match(calc.validateCalculatorSettings(s), /unique/);
  s = base(); s.volumeOptions[0].discountPercent = 100;
  assert.match(calc.validateCalculatorSettings(s), /less than 100/);
  s = base(); s.volumeOptions[0].discountPercent = -1;
  assert.match(calc.validateCalculatorSettings(s), /discount/);
  s = base(); s.deliveryOptions = [];
  assert.match(calc.validateCalculatorSettings(s), /at least one delivery/);
  s = base(); s.deliveryOptions[0].name = "  ";
  assert.match(calc.validateCalculatorSettings(s), /name cannot be empty/);
  s = base(); s.deliveryOptions[0].feePercent = 201;
  assert.match(calc.validateCalculatorSettings(s), /between 0% and 200%/);
  s = base(); s.savingsPercent = -5;
  assert.match(calc.validateCalculatorSettings(s), /Savings/);
});

test("invalid saved settings never render publicly: dropped or default fallback", () => {
  const s = calc.resolveCalculatorSettings({
    volumeOptions: [
      { id: "bad", count: -10, discountPercent: 10 },
      { id: "bad2", count: 500, discountPercent: 150 },
      { id: "good", count: 600, discountPercent: 6 },
      { id: "dupe", count: 600, discountPercent: 9 },
    ],
    deliveryOptions: [
      { id: "bad", name: "", feePercent: 10 },
      { id: "good", name: "24h Standard", note: "", feePercent: 0 },
    ],
    savingsPercent: "not-a-number",
  });
  assert.deepEqual(s.volumeOptions.map((v) => v.id), ["good"]);
  assert.deepEqual(s.deliveryOptions.map((d) => d.id), ["good"]);
  assert.equal(s.savingsPercent, 105);

  const allBad = calc.resolveCalculatorSettings({
    volumeOptions: [{ count: 0, discountPercent: 0 }],
    deliveryOptions: [{ name: "", feePercent: 999 }],
  });
  assert.equal(allBad.volumeOptions.length, 4);
  assert.equal(allBad.deliveryOptions.length, 2);
  assert.equal(allBad.defaultVolumeId, "vol-1000");
});

test("savings percent editable, including zero", () => {
  const s = calc.resolveCalculatorSettings(null);
  const vol = s.volumeOptions[1];
  const del = s.deliveryOptions[0];
  const b50 = calc.calculatePricingBreakdown(calc.resolveOffer(offerTier), vol, del, 50);
  assert.equal(b50.estimatedSavings, 5400);
  const b0 = calc.calculatePricingBreakdown(calc.resolveOffer(offerTier), vol, del, 0);
  assert.equal(b0.estimatedSavings, 0);
  assert.equal(b0.finalTotal, 10800);
});

test("editor copy of legacy record equals defaults and validates", () => {
  const editor = calc.calculatorSettingsForEditor(undefined);
  assert.equal(calc.validateCalculatorSettings(editor), null);
  assert.equal(editor.volumeOptions[0].count, 250);
  assert.equal(editor.defaultVolumeId, "vol-1000");
});
