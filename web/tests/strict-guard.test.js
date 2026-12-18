const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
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
    for (const candidate of [resolved, `${resolved}.ts`, `${resolved}.tsx`, path.join(resolved, "index.ts")]) {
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

const strictGuard = loadTsModule("lib/strict/strictContentGuard.ts");
const portfolio360 = loadTsModule("lib/portfolio360.ts");
const contentApi = loadTsModule("lib/api/content.ts", {
  react: { cache: (fn) => fn },
});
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

test("evaluateStrictPageGate does NOT take down page on non-cloud or unreachable single images and excludes 360 panoramas", async () => {
  const origFetch = global.fetch;
  try {
    strictGuard.clearStrictProbeCaches();

    // Non-cloud local image path warns but still passes gate (never takes down page)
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
    assert.equal(nonCloudGate.ok, true);
    assert.equal(nonCloudGate.imageWarning.ok, false);
    assert.deepEqual(nonCloudGate.imageWarning.nonCloudUrls, [
      "/images/about/professionals-1.webp",
    ]);

    // Legacy 360 panorama path is excluded from strict cloud check
    const legacy360Urls = strictGuard.extractImageUrlsFromGalleryTabs([
      {
        id: "tab-real-estate",
        name: "Real Estate",
        items: [
          {
            id: "re-360-bedroom1",
            title: "360 Bedroom",
            viewMode: "360",
            beforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1.jpg",
            afterSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1_final.jpg",
            panoramaSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1_final.jpg",
          },
        ],
      },
    ]);
    assert.deepEqual(legacy360Urls, []);

    // Unreachable cloud image (404) warns but still passes gate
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
    assert.equal(brokenCloudGate.ok, true);
    assert.equal(brokenCloudGate.imageWarning.ok, false);
    assert.equal(brokenCloudGate.imageWarning.failedUrls.length, 1);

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
    assert.equal(validGate.imageWarning, undefined);
  } finally {
    global.fetch = origFetch;
  }
});

test("portfolio360 excludes 360 images from Real Estate tab and keeps them only in 360 section", () => {
  const realEstateTab = {
    id: "tab-real-estate",
    name: "Real Estate",
    items: [
      {
        id: "re-1",
        title: "HDR Exposure Blending",
        beforeSrc: "https://res.cloudinary.com/demo/image/upload/before.jpg",
        afterSrc: "https://res.cloudinary.com/demo/image/upload/after.jpg",
      },
      {
        id: "re-360-bedroom1",
        title: "360 Virtual Staging — Modern Bedroom",
        viewMode: "360",
        beforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1.jpg",
        afterSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1_final.jpg",
        panoramaSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1_final.jpg",
        panoramaBeforeSrc: "/Portfolio/Real Estate/360 Virtual Staging/bedroom1.jpg",
      },
    ],
  };

  const non360 = portfolio360.getNon360ItemsForTab(realEstateTab);
  assert.equal(non360.length, 1);
  assert.equal(non360[0].id, "re-1");

  const mapped360 = portfolio360.getMapped360Items([realEstateTab], portfolio360.DEFAULT_PORTFOLIO_360_CONFIG);
  assert.equal(mapped360.items.length, 1);
  assert.equal(
    mapped360.items[0].panoramaSrc,
    "https://res.cloudinary.com/y84kjigc/image/upload/f_auto,q_auto/v1797492290/onenine/migrated/portfolio/real_estate/360_virtual_staging/bedroom1_final.jpg"
  );
});

test("SSR content API retries once and serves stale-while-revalidate or static fallback when backend fails", async () => {
  const origFetch = global.fetch;
  try {
    // 1. First fetch succeeds -> populates SWR stale cache; second call fails twice -> serves stale_cache
    let callCount = 0;
    global.fetch = async (url) => {
      callCount += 1;
      const u = String(url);
      if (callCount === 1 && u.includes("/pages/home")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              slug: "home",
              title: "Cached Live Home",
              hero: { slides: [{ id: 1, image: "https://res.cloudinary.com/demo/image/upload/hero.jpg", title: "Hi", description: "Desc", link: "/real-estate", category: "RE", alt: "Alt" }] },
              sections: [],
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ success: false, message: "503 sleeping" }), {
        status: 503,
        headers: { "content-type": "application/json" },
      });
    };

    const liveHome = await contentApi.getPageContentResult("home", true);
    assert.equal(liveHome.status, "ok");
    assert.equal(liveHome.source, "live");
    assert.equal(liveHome.data.title, "Cached Live Home");

    // Backend now fails twice (initial + 1 retry) -> falls back to stale_cache
    const beforeFailureCalls = callCount;
    const staleHome = await contentApi.getPageContentResult("home", true);
    assert.equal(staleHome.status, "ok");
    assert.equal(staleHome.source, "stale_cache");
    assert.equal(staleHome.stale, true);
    assert.equal(staleHome.data.title, "Cached Live Home");
    assert.ok(callCount - beforeFailureCalls >= 2, "Expected initial attempt + 1 retry");

    // Gallery with cold instance (no stale cache yet) -> falls back to static_fallback
    const fallbackGallery = await contentApi.getGalleryTabsResult(true);
    assert.equal(fallbackGallery.status, "ok");
    assert.equal(fallbackGallery.source, "static_fallback");
    assert.ok(Array.isArray(fallbackGallery.data) && fallbackGallery.data.length > 0);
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
