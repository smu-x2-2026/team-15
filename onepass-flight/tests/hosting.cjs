// The public site must give the same baggage answers as the app and leave server files out of the static export.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const ts = require("typescript");
require.extensions[".ts"] = require.extensions[".tsx"] = (mod, file) => mod._compile(
  ts.transpileModule(fs.readFileSync(file, "utf8"), {compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText, file);
const app = require("../app/api/baggage/route");
const { options } = require("../lib/baggage-rules");
const { examples } = require("../lib/examples");
const load = source => import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));

async function run() {
  const { default: config } = await import("../docs/hosting/next.config.mjs");
  assert.equal(config.output, "export");
  const served = file => config.pageExtensions.some(end => file.endsWith("." + end));
  assert.ok(served("page.tsx") && served("layout.tsx"));
  for (const name of fs.readdirSync("app/api")) assert.ok(!served(fs.readdirSync("app/api/" + name)[0]), name);

  const { bundle } = await import("../docs/hosting/worker/bundle.mjs");
  const bundled = await bundle("app/api/baggage/route.ts");
  const entry = fs.readFileSync("docs/hosting/worker/entry.mjs", "utf8");
  const { default: worker } = await load(`const GET = (_, key) => Response.json({key});\nconst baggage = ${bundled};\nconst assets = {};\n${entry}`);
  const call = (query, method = "GET") => worker.fetch(new Request("https://example.test/api/baggage?" + new URLSearchParams(query), {method}), {});

  const queries = [{}, {number: "7C102"}, {number: "XX100", date: "2027-02-01", from: "ICN", to: "NRT"},
    {number: "7C102", date: "2027-02-01", from: "CJU", to: "GMP", fare: "wrong"},
    {number: "KE81", date: "2027-02-01", from: "ICN", fromIcao: "RKSI", to: "JFK", toIcao: "KJFK", fare: "economy"},
    {number: "YP101", date: "2027-02-01", from: "ICN", fromIcao: "RKSI", to: "LAX", toIcao: "KLAX"},
    ...[["VJ861", "SGN", "eco"], ["VN417", "HAN", "economy"], ["SQ607", "SIN", "lite"], ["MM706", "KIX", "standard"]].map(([number, to, fare]) => ({number, date: "2027-02-01", from: "ICN", to, fare}))];
  for (const {legs} of examples) for (const {flight: f} of legs) for (const fare of ["", ...options(f).map(o => o.id)])
    queries.push({number: f.number, date: f.departureDate, from: f.departure.code, fromIcao: f.departure.icao, to: f.arrival.code, toIcao: f.arrival.icao, fare});
  const seen = new Set();
  for (const query of queries) {
    const expected = await app.GET(new Request("https://example.test/api/baggage?" + new URLSearchParams(query)));
    const answer = await call(query);
    assert.equal(answer.status, expected.status, JSON.stringify(query));
    assert.deepEqual(await answer.json(), await expected.json(), JSON.stringify(query));
    seen.add(answer.status);
  }
  assert.deepEqual([...seen].sort(), [200, 400, 404]);
  assert.equal((await call({}, "POST")).status, 405);
  // The lookup route still receives the server key and unknown paths stay 404.
  assert.deepEqual(await (await worker.fetch(new Request("https://example.test/api/flight"), {AERODATABOX_API_KEY: "test"})).json(), {key: "test"});
  assert.equal((await worker.fetch(new Request("https://example.test/api/other"), {})).status, 404);

  // A package import must stop the build instead of failing on the live site.
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "onepass-"));
  try {
    fs.writeFileSync(path.join(folder, "a.ts"), 'import { useState } from "react";\nexport const x = useState;');
    await assert.rejects(bundle("a.ts", folder), /package "react"/);
  } finally { fs.rmSync(folder, {recursive: true}); }
  console.log(`PASS public site: static export settings and ${queries.length} baggage answers same as the app`);
}
run().catch(error => { console.error(error); process.exitCode = 1; });
