import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import ts from "typescript";
import { bundle } from "./bundle.mjs";

const root = process.cwd();
// --check builds and validates without the hosting settings, which stay out of the repository.
const checkOnly = process.argv.includes("--check");
const settings = checkOnly ? null : await readFile(".openai/hosting.json").catch(() => {
  throw new Error("Missing .openai/hosting.json. It exists only in the deployed project. Use --check to test the build without it.");
});
const env = { ...process.env };
// The worker reads the runtime binding. The browser build never needs this secret.
delete env.AERODATABOX_API_KEY;
const built = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { cwd: root, env, stdio: "inherit" });
assert.equal(built.status, 0, "Next export failed");

const exportDir = resolve(root, "out");
const files = await readdir(exportDir, { recursive: true, withFileTypes: true });
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
};
const assets = {};
for (const entry of files) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  const route = "/" + relative(exportDir, file).replaceAll("\\", "/");
  const body = await readFile(file);
  assets[route] = [mime[extname(file)] ?? "application/octet-stream", body.toString("base64")];
}
assert.ok(assets["/index.html"] && assets["/sky.webp"] && assets["/world.svg"]);
const handler = await readFile("worker/flight.ts","utf8");
const { outputText } = ts.transpileModule(handler, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const baggage = await bundle("app/api/baggage/route.ts", root);
const source = outputText + "\nconst baggage = " + baggage + ";\nconst assets = " + JSON.stringify(assets) + ";\n" +
  await readFile("worker/entry.mjs","utf8");
assert.ok(gzipSync(source).length < 3 * 1024 * 1024, "Worker exceeds the compressed size limit");
const mod = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
const home = await mod.default.fetch(new Request("https://test.example/"), {});
assert.equal(home.status, 200);
assert.match(await home.text(), /OnePass/);
const missingSecret = await mod.default.fetch(
  new Request("https://test.example/api/flight?number=KE901&date=2026-12-22"), {},
);
assert.equal(missingSecret.status, 503);
const rule = await mod.default.fetch(
  new Request("https://test.example/api/baggage?number=7C102&date=2026-12-30&from=CJU&to=GMP&fare=standard"), {},
);
assert.equal(rule.status, 200);
assert.equal((await rule.json()).seat.id, "standard");

if (settings) {
  await mkdir("dist/server", { recursive: true });
  await mkdir("dist/.openai", { recursive: true });
  await writeFile("dist/server/index.js", source);
  await writeFile("dist/.openai/hosting.json", settings);
}
console.log(`Worker validated${checkOnly ? " (check only, nothing written)" : ""}, ${Object.keys(assets).length} routes and assets, ${gzipSync(source).length} bytes compressed.`);
