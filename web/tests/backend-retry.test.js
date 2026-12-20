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

test("data-fetch retry delays follow the same schedule, then exhaust", () => {
  // Attempt 1 runs immediately; failures schedule attempts at 5/10/20/35/55/80s.
  assert.equal(retry.nextBackendRetryDelayMs(1, 0), 5_000);
  assert.equal(retry.nextBackendRetryDelayMs(1, 3_000), 2_000);
  assert.equal(retry.nextBackendRetryDelayMs(2, 6_000), 4_000);
  assert.equal(retry.nextBackendRetryDelayMs(6, 55_000), 25_000);
  // 7 attempts total (offsets length): after the 7th failure, exhausted.
  assert.equal(retry.nextBackendRetryDelayMs(7, 80_000), null);
  assert.equal(retry.nextBackendRetryDelayMs(0, 0), null);
  // Budget cap wins even if attempts remain.
  assert.equal(retry.nextBackendRetryDelayMs(2, retry.BACKEND_RETRY_BUDGET_MS), null);
  // A slow attempt that overruns its offset retries immediately.
  assert.equal(retry.nextBackendRetryDelayMs(1, 14_500), 0);
});

test("sub-service gate retries the real fetch with the branded loader", () => {
  const src = fs.readFileSync(
    path.resolve(__dirname, "..", "components/smartphoto/SubServiceDetailContent.tsx"),
    "utf8"
  );
  assert.match(src, /nextBackendRetryDelayMs\(attempt/);
  assert.match(src, /<BackendRetryLoader/);
  // Budget already exhausted in-component: no second probe cycle.
  assert.match(src, /retryBeforeUnderWork=\{false\}/);
  // Strict cloud-only: no static fallback data path in the gate.
  assert.doesNotMatch(src, /fallbackPages|fallbackServices|staticFallback/i);
});
