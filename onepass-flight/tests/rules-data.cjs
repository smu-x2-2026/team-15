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
assert.deepEqual(files, ["7C.json", "AF.json", "FR.json", "KE.json", "LJ.json", "LO.json", "MM.json", "OZ.json", "RF.json", "SQ.json", "TP.json", "TW.json", "U2.json", "VJ.json", "VN.json", "YP.json", "ZE.json"]);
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

const europe = examples[0].legs.map((l,i)=>({...l,id:String(i)}));
const { summarize, JourneySummary } = require("../app/journey-summary");
const { assess } = require("../app/bag-check");
const rules = europe.map(limits);
assert.ok(rules.every(Boolean));
assert.deepEqual(rules.map(r=>r.pieces),[1,0,0,1,1,1]);
assert.deepEqual(rules.map(r=>r.count),[1,0,0,1,1,1]);
const summary = summarize(rules);
assert.equal(summary.noBag,true);
assert.match(summary.cabin,/개인 소지품 1개만 · 2 kg/);
assert.match(summary.extra,/40 × 30 × 12 cm/);
const screen = renderToStaticMarkup(createElement(JourneySummary,{segments:europe}));
assert.equal((screen.match(/<summary /g)||[]).length,6);
assert.doesNotMatch(screen,/아직 지원하지 않는 구간|좌석 정보가 없어요/);
const bag = {mode:"cabin",h:"40",w:"30",d:"12",kg:"2"};
assert.equal(assess(europe[1],[bag],true).label,"가능");
assert.equal(assess(europe[2],[bag],true).label,"확인 필요");
assert.equal(assess(europe[2],[{...bag,d:"21"}],true).label,"기준 초과");
assert.equal(assess(europe[4],[{...bag,kg:"2.1"}],true).label,"기준 초과");
assert.equal(assess(europe[4],[bag,{...bag,h:"55",w:"40",d:"23",kg:"8"}],true).label,"가능");
assert.equal(assess(europe[3],[{...bag,h:"55",w:"40",d:"25",kg:"10"}],true).label,"가능");
assert.equal(limits({...europe[2],fare:"regular"}).kg,10);
assert.equal(limits({...europe[2],fare:"plus"}).perBag,20);
assert.equal(limits({...europe[3],fare:"discount"}).pieces,0);
assert.equal(limits({...europe[4],fare:"saver"}).pieces,0);
assert.equal(limits({...europe[2],flight:{...europe[2].flight,codeshare:true}}),null);
// Editing the data alone changes both the calculation and the wording.
const jeju = require(`${dir}/7C.json`);
jeju.fares.find(f => f.id === "standard").checkedKg = 17;
jeju.fees.airportPerKg = 3500;
assert.equal(rule("7C102", "standard").total, 17);
assert.match(fees("7C102", "standard"), /총 17 kg 이내.*1 kg당 3,500원/);
console.log("PASS rule data shape, values and use on screen");
