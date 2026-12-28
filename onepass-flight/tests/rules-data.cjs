// Baggage numbers come from data/. Checks their shape, their values and that screens read them.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = require.extensions[".tsx"] = (mod, path) => mod._compile(
  ts.transpileModule(fs.readFileSync(path, "utf8"), {compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
  }}).outputText, path);
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { limits } = require("../app/journey-summary");
const { ExcessBaggage } = require("../app/excess-baggage");
const { examples } = require("../lib/examples");

const dir = `${__dirname}/../data/airlines`;
const files = fs.readdirSync(dir).sort();
assert.deepEqual(files, ["7C.json", "AF.json", "KE.json", "LJ.json", "OZ.json", "RF.json", "TW.json", "YP.json", "ZE.json"]);
for (const file of files) {
  const rule = require(`${dir}/${file}`);
  assert.equal(`${rule.code}.json`, file);
  assert.ok(rule.name && rule.scope && rule.fares.length, file);
  assert.equal(new Set(rule.fares.map(f => f.id)).size, rule.fares.length, file);
  for (const url of Object.values(rule.sources)) assert.match(url, /^https:\/\//, file);
  assert.ok(rule.aiCheckedAt === null || /^\d{4}-\d{2}-\d{2}$/.test(rule.aiCheckedAt), file);
  // null means nobody has compared the numbers with the official page yet.
  assert.ok(rule.verifiedAt === null || /^\d{4}-\d{2}-\d{2}$/.test(rule.verifiedAt), file);
}

const flights = examples.flatMap(t => t.legs.map(l => l.flight));
const pick = number => flights.find(f => f.number === number);
const rule = (number, fare) => limits({id: "", flight: pick(number), fare});
assert.deepEqual(["basic", "standard", "biz-lite"].map(f => rule("7C102", f).total), [0, 15, 30]);
assert.deepEqual(["economy", "prestige"].map(f => rule("KE1013", f).total), [20, 30]);
assert.deepEqual(["economy", "prestige", "first"].map(f => rule("KE901", f).pieces), [1, 2, 3]);

const fees = (number, fare) => renderToStaticMarkup(createElement(ExcessBaggage, {segments: [{id: "", flight: pick(number), fare}]}));
assert.match(fees("7C102", "basic"), /최초 15 kg은 15,000원, 이후 추가 5 kg은 10,000원/);
assert.match(fees("KE901", "economy"), /2번째 가방 130,000원, 3번째부터는 개당 200,000원/);

// Editing the data alone changes both the calculation and the wording.
const jeju = require(`${dir}/7C.json`);
jeju.fares.find(f => f.id === "standard").checkedKg = 17;
jeju.fees.airportPerKg = 3500;
assert.equal(rule("7C102", "standard").total, 17);
assert.match(fees("7C102", "standard"), /총 17 kg 이내.*1 kg당 3,500원/);
console.log("PASS rule data shape, values and use on screen");
