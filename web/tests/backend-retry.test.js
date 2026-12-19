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

const retry = loadTsModule("lib/strict/backendRetry.ts");

test("retry schedule covers the ~90s cold-start window", () => {
  assert.deepEqual([...retry.BACKEND_RETRY_OFFSETS_S], [0, 5, 10, 20, 35, 55, 80]);
  const lastStart = retry.BACKEND_RETRY_OFFSETS_S.at(-1) * 1000;
  assert.ok(lastStart < retry.BACKEND_RETRY_BUDGET_MS);
  assert.ok(retry.BACKEND_RETRY_BUDGET_MS <= 95_000);
});

test("only BACKEND_UNAVAILABLE is retryable", () => {
  assert.equal(retry.isRetryableBackendFailure("BACKEND_UNAVAILABLE"), true);
  assert.equal(retry.isRetryableBackendFailure(undefined, "BACKEND_UNAVAILABLE"), true);
  assert.equal(retry.isRetryableBackendFailure("BACKEND_EMPTY_DATA"), false);
  assert.equal(retry.isRetryableBackendFailure("UNDER_WORK"), false);
  assert.equal(retry.isRetryableBackendFailure(undefined, undefined), false);
});

test("probe targets the failed endpoint, safely", () => {
  assert.equal(retry.resolveProbeEndpoint("/pages/home"), "/pages/home");
  assert.equal(retry.resolveProbeEndpoint("/services"), "/services");
  assert.equal(retry.resolveProbeEndpoint("https://evil.example/x"), "/health");
  assert.equal(retry.resolveProbeEndpoint("/pages/home?x=1"), "/health");
  assert.equal(retry.resolveProbeEndpoint(undefined), "/health");
  assert.equal(
    retry.buildProbeUrl("https://api.example.com/api/v1/", "/pages/home"),
    "https://api.example.com/api/v1/pages/home"
  );
});

test("probe timeout shrinks to fit the budget", () => {
  assert.equal(retry.probeTimeoutMs(0), 12_000);
  assert.equal(retry.probeTimeoutMs(80_000), 12_000);
  assert.equal(retry.probeTimeoutMs(91_500), 1_000);
});
