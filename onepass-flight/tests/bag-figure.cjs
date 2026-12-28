// The bag picture must show typed sizes first and never invent a limit for unknown legs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = require.extensions[".tsx"] = (mod, path) => mod._compile(
  ts.transpileModule(fs.readFileSync(path, "utf8"), {compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText, path);
const { renderToStaticMarkup } = require("react-dom/server");
const { createElement } = require("react");
const { commonCabinSize, validSize } = require("../lib/bag-size");
const { BagFigure } = require("../app/bag-figure");
const { examples } = require("../lib/examples");
const trip = name => examples.find(t => t.name === name).legs.map((l, i) => ({...l, id: String(i)}));
const label = (bag, base) => renderToStaticMarkup(createElement(BagFigure, {name: "가방 1", bag, base})).match(/aria-label="([^"]*)"/)[1];
const empty = {h: "", w: "", d: ""};

const jeju = commonCabinSize(trip("제주 왕복"));
assert.deepEqual(jeju, {h: 55, w: 40, d: 20});
// Each side uses the strictest leg: Air France allows 35 x 25, Korean Air 40 x 20.
const portugal = trip("포르투갈 여행");
assert.deepEqual(commonCabinSize(portugal), {h: 55, w: 35, d: 20});
// Basic fares do not include a full-size cabin bag.
assert.equal(commonCabinSize(portugal.map(l => l.flight.number === "AF1124" ? {...l, fare: "basic"} : l)), null);
assert.equal(commonCabinSize(trip("유럽 한 달 여행")), null);
assert.deepEqual(commonCabinSize(trip("유럽 한 달 여행").slice(3)),{h:55,w:40,d:23});
assert.equal(commonCabinSize([]), null);

assert.equal(label(empty, jeju), "가방 1 크기 그림 · 높이 기준 55 cm, 너비 기준 40 cm, 깊이 기준 20 cm");
assert.equal(label({h: "60", w: "", d: "25.5"}, jeju), "가방 1 크기 그림 · 높이 60 cm, 너비 기준 40 cm, 깊이 25.5 cm");
assert.equal(label(empty, null), "가방 1 크기 그림 · 높이, 너비, 깊이");
for (const bad of ["", "0", "-5", "1000", "1.234", "1e2"]) assert.equal(validSize(bad), false, bad);
for (const good of ["0.01", "55", "999", "25.5"]) assert.equal(validSize(good), true, good);
console.log("PASS bag picture sizes, strictest cabin limit and unknown legs");
