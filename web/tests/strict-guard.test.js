const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function loadTsModule(relPath, extraMocks = {}) {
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
  const customRequire = (specifier) => {
    if (specifier in extraMocks) return extraMocks[specifier];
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

const strictGuard = loadTsModule("lib/strict/strictContentGuard.ts");
const mailer = loadTsModule("lib/alerts/underWorkMailer.ts", {
  nodemailer: {
    createTransport: () => ({
      sendMail: async () => ({ messageId: "mock-id" }),
    }),
  },
});

test("isCloudImageUrl allows HTTPS cloud URLs and rejects local/invalid URLs", () => {
  assert.equal(
    strictGuard.isCloudImageUrl(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/sample.jpg"
    ),
    true
  );
  assert.equal(
    strictGuard.isCloudImageUrl(
      "https://rtcflmsmhsuouytntegg.supabase.co/storage/v1/object/public/test.webp"
    ),
    true
  );
  assert.equal(
    strictGuard.isCloudImageUrl(
      "https://dl.dropboxusercontent.com/scl/fi/abc/photo.jpg"
    ),
    true
  );
  assert.equal(
    strictGuard.isCloudImageUrl(
      "/api/panorama-proxy?url=https%3A%2F%2Fres.cloudinary.com%2Fdemo%2Fpano.jpg"
    ),
    true
  );

  assert.equal(strictGuard.isCloudImageUrl("/Portfolio/Real Estate/1.jpg"), false);
  assert.equal(strictGuard.isCloudImageUrl("/images/homepage/banner-1.webp"), false);
  assert.equal(strictGuard.isCloudImageUrl("http://localhost:3000/a.jpg"), false);
  assert.equal(strictGuard.isCloudImageUrl("https://127.0.0.1/a.jpg"), false);
  assert.equal(strictGuard.isCloudImageUrl("data:image/png;base64,AAAA"), false);
  assert.equal(strictGuard.isCloudImageUrl(""), false);
});

test("evaluateStrictPageGate fails when backend returns error or empty data", async () => {
  const errGate = await strictGuard.evaluateStrictPageGate({
    route: "/",
    pageLabel: "Home Page",
    backendChecks: [
      {
        name: "Home Page CMS",
        endpoint: "/pages/home",
        result: { data: null, status: "error", error: "Connection refused" },
      },
    ],
    imageUrls: ["https://res.cloudinary.com/demo/image/upload/sample.jpg"],
    requireCloudImages: true,
    triggerSource: "ssr_gate",
  });

  assert.equal(errGate.ok, false);
  assert.equal(errGate.errorCode, "BACKEND_UNAVAILABLE");
  assert.equal(errGate.alertInput.backendCheck.ok, false);
  assert.equal(errGate.alertInput.route, "/");

  const emptyGate = await strictGuard.evaluateStrictPageGate({
    route: "/services",
    pageLabel: "Services Catalog",
    backendChecks: [
      {
        name: "Services",
        endpoint: "/services",
        result: { data: [], status: "ok" },
      },
    ],
    imageUrls: [],
    requireCloudImages: true,
    triggerSource: "ssr_gate",
  });

  assert.equal(emptyGate.ok, false);
  assert.equal(emptyGate.errorCode, "BACKEND_EMPTY_DATA");
});

test("evaluateStrictPageGate fails on non-cloud or unreachable cloud images and passes when valid", async () => {
  const origFetch = global.fetch;
  try {
    strictGuard.clearStrictProbeCaches();

    // Non-cloud local image path
    const nonCloudGate = await strictGuard.evaluateStrictPageGate({
      route: "/about-us",
      pageLabel: "About Us",
      backendChecks: [
        {
          name: "About Page",
          endpoint: "/pages/about-us",
          result: { data: { slug: "about-us" }, status: "ok" },
        },
      ],
      imageUrls: ["/images/about/professionals-1.webp"],
      requireCloudImages: true,
      triggerSource: "ssr_gate",
    });
    assert.equal(nonCloudGate.ok, false);
    assert.equal(nonCloudGate.errorCode, "CLOUD_IMAGE_INVALID");
    assert.deepEqual(nonCloudGate.alertInput.cloudCheck.nonCloudUrls, [
      "/images/about/professionals-1.webp",
    ]);

    // Unreachable cloud image (404)
    global.fetch = async () =>
      new Response(null, {
        status: 404,
        statusText: "Not Found",
      });

    strictGuard.clearStrictProbeCaches();
    const brokenCloudGate = await strictGuard.evaluateStrictPageGate({
      route: "/real-estate",
      pageLabel: "Real Estate",
      backendChecks: [
        {
          name: "Real Estate",
          endpoint: "/services/real-estate",
          result: { data: { id: "real-estate" }, status: "ok" },
        },
      ],
      imageUrls: ["https://res.cloudinary.com/demo/image/upload/missing.jpg"],
      requireCloudImages: true,
      bypassCache: true,
      triggerSource: "ssr_gate",
    });
    assert.equal(brokenCloudGate.ok, false);
    assert.equal(brokenCloudGate.errorCode, "CLOUD_IMAGE_UNREACHABLE");
    assert.equal(brokenCloudGate.alertInput.cloudCheck.failedUrls.length, 1);

    // Valid reachable cloud image (200 image/webp)
    global.fetch = async () =>
      new Response(null, {
        status: 200,
        headers: { "content-type": "image/webp" },
      });

    strictGuard.clearStrictProbeCaches();
    const validGate = await strictGuard.evaluateStrictPageGate({
      route: "/real-estate",
      pageLabel: "Real Estate",
      backendChecks: [
        {
          name: "Real Estate",
          endpoint: "/services/real-estate",
          result: { data: { id: "real-estate" }, status: "ok" },
        },
      ],
      imageUrls: ["https://res.cloudinary.com/demo/image/upload/valid.webp"],
      requireCloudImages: true,
      bypassCache: true,
      triggerSource: "ssr_gate",
    });
    assert.equal(validGate.ok, true);
  } finally {
    global.fetch = origFetch;
  }
});

test("sendUnderWorkAlert targets karthikrajay.cc@gmail.com with payload and deduplicates repeats", async () => {
  const origFetch = global.fetch;
  const origWebhook = process.env.UNDERWORK_ALERT_WEBHOOK_URL;
  const origCooldown = process.env.UNDERWORK_ALERT_COOLDOWN_MS;
  const capturedBodies = [];

  try {
    mailer.resetAlertCooldownsForTest();
    process.env.UNDERWORK_ALERT_WEBHOOK_URL = "https://example.invalid/hook";
    process.env.UNDERWORK_ALERT_COOLDOWN_MS = "60000";

    global.fetch = async (_url, init) => {
      capturedBodies.push(JSON.parse(init.body));
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    const first = await mailer.sendUnderWorkAlert({
      route: "/",
      triggerSource: "ssr_gate",
      reasonCode: "BACKEND_UNAVAILABLE",
      message: "Backend timeout on home page",
      backendCheck: { ok: false, endpoint: "/pages/home", status: 503 },
      cloudCheck: { ok: true, totalChecked: 0 },
    });

    assert.equal(first.ok, true);
    assert.equal(first.dispatched, true);
    assert.equal(first.recipient, "karthikrajay.cc@gmail.com");
    assert.equal(first.transport, "apps_script_webhook");
    assert.equal(capturedBodies.length, 1);
    assert.equal(capturedBodies[0].to, "karthikrajay.cc@gmail.com");
    assert.equal(capturedBodies[0].payload.reasonCode, "BACKEND_UNAVAILABLE");
    assert.equal(capturedBodies[0].payload.route, "/");

    const second = await mailer.sendUnderWorkAlert({
      route: "/",
      triggerSource: "ssr_gate",
      reasonCode: "BACKEND_UNAVAILABLE",
      message: "Backend timeout on home page",
      backendCheck: { ok: false, endpoint: "/pages/home", status: 503 },
      cloudCheck: { ok: true, totalChecked: 0 },
    });

    assert.equal(second.ok, true);
    assert.equal(second.dispatched, false);
    assert.equal(second.deduplicated, true);
    assert.equal(capturedBodies.length, 1);
  } finally {
    global.fetch = origFetch;
    if (origWebhook === undefined) delete process.env.UNDERWORK_ALERT_WEBHOOK_URL;
    else process.env.UNDERWORK_ALERT_WEBHOOK_URL = origWebhook;
    if (origCooldown === undefined) delete process.env.UNDERWORK_ALERT_COOLDOWN_MS;
    else process.env.UNDERWORK_ALERT_COOLDOWN_MS = origCooldown;
  }
});
