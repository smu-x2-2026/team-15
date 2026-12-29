// The airport note appears only for a real transfer, and the checked bag card names the airlines that charge.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = require.extensions[".tsx"] = (mod, path) => mod._compile(
  ts.transpileModule(fs.readFileSync(path, "utf8"), {compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText, path);
const { renderToStaticMarkup } = require("react-dom/server");
const { createElement } = require("react");
const { airportChange } = require("../lib/trip-day");
const { manualFlight } = require("../lib/manual-flight");
const { examples } = require("../lib/examples");
const { JourneySummary } = require("../app/journey-summary");

for (const {name, legs} of examples)
  legs.slice(1).forEach(({flight}, i) => assert.equal(airportChange(legs[i].flight, flight), false, `${name} ${i+2}`));
const fly = (number, date, details) => manualFlight(number, date, details).flight;
const landed = fly("KE1012", "2027-03-01", {from: "CJU", to: "GMP", start: "09:00", end: "10:10"});
const leave = (date, start) => fly("KE901", date, {from: "ICN", to: "CDG", start});
assert.equal(airportChange(landed, leave("2027-03-01", "14:00")), true);
assert.equal(airportChange(landed, leave("2027-03-02", "10:09")), true);
assert.equal(airportChange(landed, leave("2027-03-02", "10:10")), false);
assert.equal(airportChange(landed, fly("KE1013", "2027-03-01", {from: "GMP", to: "CJU", start: "12:00"})), false);
// Without an arrival time only the calendar days are known.
const noEnd = fly("KE1012", "2027-03-01", {from: "CJU", to: "GMP", start: "09:00"});
assert.equal(airportChange(noEnd, leave("2027-03-02", "14:00")), true);
assert.equal(airportChange(noEnd, leave("2027-03-03", "14:00")), false);

const card = legs => renderToStaticMarkup(createElement(JourneySummary, {segments: legs.map((leg, i) => ({...leg, id: String(i)}))}))
  .split("무료 위탁 수하물")[1].split("</dl>")[0].replace(/<[^>]*>/g, "|").replace(/\|+/g, "|");
const legs = name => examples.find(t => t.name === name).legs;
const europe = legs("유럽 한 달 여행"), seat = (leg, fare) => ({...leg, fare});
assert.equal(card(europe), " · 6구간 중 4구간 포함|1개 · 개당 23 kg 이내|가방당 세 변 합 158 cm 이내|이지젯 · 라이언에어는 위탁 수하물이 유료예요.|");
assert.equal(card(legs("제주 왕복")), "|총 15 kg 이내|가방당 세 변 합 158 cm 이내|");
assert.equal(card(europe.slice(1, 3)), "|무료 위탁 미포함|모든 구간에서 위탁 수하물이 유료예요.|");
assert.equal(card([europe[1]]), "|무료 위탁 미포함|위탁 수하물이 유료예요.|");
// The same airline can include a bag on one flight and charge on another.
assert.match(card([europe[4], seat(europe[5], "saver")]), /2구간 중 1구간 포함.*\|2구간 LOT 폴란드항공은 위탁 수하물이 유료예요\./);
console.log("PASS transfer note within a day only and checked bag wording for mixed trips");
