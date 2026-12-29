// Run from the OnePass app root with node tests/jeju-basic.cjs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

function compile(mod, path) {
  const source = fs.readFileSync(path, "utf8");
  const compilerOptions = {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
  };
  mod._compile(ts.transpileModule(source, { compilerOptions }).outputText, path);
}
require.extensions[".ts"] = require.extensions[".tsx"] = compile;

const { JourneySummary } = require("../app/journey-summary");
const { examples } = require("../lib/examples");
const { flightId } = require("../app/trip-data");
const trip = examples.find(t => t.name === "제주 왕복");
for (const [fare, expected] of [
  ["basic", "미포함"], ["standard", "총 15 kg 이내"], ["biz-lite", "총 30 kg 이내"],
]) {
  const segments = trip.legs.map(leg => ({
    ...leg, id: flightId(leg.flight),
    fare: leg.flight.number === "7C102" ? fare : leg.fare,
  }));
  const html = renderToStaticMarkup(createElement(JourneySummary, {segments}));
  assert.ok(!html.includes("<select"), "baggage view must not ask for a seat");
  const rows = Array.from(html.matchAll(/<summary\b[^>]*>([\s\S]*?)<\/summary>/g),
    m => m[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
  const row = rows.find(line => line.includes("7C102"));
  const cabin = "기내 가방 1개 + 개인 소지품 1개 · 합계 10kg 이내";
  assert.ok(html.includes(`>${cabin}</dd>`));
  assert.ok(row.includes(cabin));
  assert.ok(rows.find(line => line.includes("KE1013")).includes(cabin));
  const koreanSize = "세 변 합 115cm 이내 또는 55×40×20cm 이내";
  assert.ok(html.includes(koreanSize));
  assert.ok(!html.split("구간별 수하물 비교")[0].includes(koreanSize));
  const korean = renderToStaticMarkup(createElement(JourneySummary, {segments: [segments[0]]}));
  assert.ok(korean.split("구간별 수하물 비교")[0].includes(koreanSize));
  assert.ok(row, "7C102 summary is missing");
  assert.equal(row.split("무료 위탁").length - 1, 1, row);
  assert.ok(row.includes("무료 위탁 " + expected), row);
  assert.ok(rows.some(line => line.includes("KE1013") && line.includes("총 20 kg 이내")));
  if (fare === "basic") {
    assert.ok(html.includes("위탁 수하물 유료"));
    assert.ok(html.includes("2구간 중 1구간 포함") && html.includes("제주항공은 위탁 수하물이 유료예요."), "names the paid airline");
  } else assert.ok(!html.includes("구간 포함") && !html.includes("유료"), "nothing to pay when every flight includes a bag");
}
console.log("PASS 7C102 Basic, Standard, BIZ LITE and KE1013");
