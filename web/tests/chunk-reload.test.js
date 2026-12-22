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

const chunk = loadTsModule("lib/strict/chunkReload.ts");

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, value),
  };
}

test("detects chunk load failures", () => {
  assert.equal(chunk.isChunkLoadError({ name: "ChunkLoadError" }), true);
  assert.equal(
    chunk.isChunkLoadError({ message: "Loading chunk 123 failed." }),
    true
  );
  assert.equal(
    chunk.isChunkLoadError({ message: "Loading CSS chunk app failed." }),
    true
  );
  assert.equal(
    chunk.isChunkLoadError({
      message:
        "Failed to fetch dynamically imported module: https://example.com/_next/static/chunks/page.js",
    }),
    true
  );
  assert.equal(
    chunk.isChunkLoadError({ message: "Importing a module script failed." }),
    true
  );
});

test("does not treat other runtime errors as chunk failures", () => {
  assert.equal(chunk.isChunkLoadError({ message: "Cannot read properties of undefined" }), false);
  assert.equal(chunk.isChunkLoadError({ name: "TypeError", message: "fetch failed" }), false);
  assert.equal(chunk.isChunkLoadError(undefined), false);
  assert.equal(chunk.isChunkLoadError(null), false);
  assert.equal(chunk.isChunkLoadError({}), false);
});

test("auto reload is claimed once per route inside the window", () => {
  const storage = fakeStorage();
  const t0 = 1_000_000;
  assert.equal(chunk.claimChunkReload("/", storage, t0), true);
  // Second failure right after the reload: no more reloads, show Under Work.
  assert.equal(chunk.claimChunkReload("/", storage, t0 + 5_000), false);
  // A different route gets its own single reload.
  assert.equal(chunk.claimChunkReload("/pricing", storage, t0 + 5_000), true);
  // After the window passes, a fresh chunk failure may reload once again.
  assert.equal(
    chunk.claimChunkReload("/", storage, t0 + chunk.CHUNK_RELOAD_WINDOW_MS + 1),
    true
  );
});

test("broken storage never allows a reload loop", () => {
  const storage = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
  assert.equal(chunk.claimChunkReload("/", storage, 1_000_000), false);
});
