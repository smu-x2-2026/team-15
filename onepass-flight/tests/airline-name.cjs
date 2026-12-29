// Every screen names an airline the same way, while the stored flight keeps the name it was given.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = require.extensions[".tsx"] = (mod, path) => mod._compile(
  ts.transpileModule(fs.readFileSync(path, "utf8"), {compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText, path);
const { airlineLabel } = require("../lib/airline-name");
const { airlineSource } = require("../lib/baggage-source");
const { suggestedAirline } = require("../lib/manual-flight");
const { examples } = require("../lib/examples");

for (const {name, legs} of examples) for (const {flight} of legs) {
  const before = JSON.stringify(flight);
  assert.equal(airlineLabel(flight), airlineSource(flight).name, `${name} ${flight.number}`);
  assert.equal(JSON.stringify(flight), before);
}
// Names as the flight provider sends them.
for (const [airline, label] of [["Singapore Airlines","싱가포르항공"],["Vietnam Airlines","베트남항공"],["VietJetAir","비엣젯항공"],
  ["Air Premia","에어프레미아"],["T'Way Air","트리니티항공(구 티웨이)"],["LOT - Polish Airlines","LOT 폴란드항공"],["대한항공","대한항공"]])
  assert.equal(airlineLabel({airline}), label);
for (const code of ["KE","7C","TW","LJ","ZE","RF","YP","AF","BA","TP","LO","U2","FR","VJ","VN","SQ","MM"])
  assert.match(airlineLabel({airline: suggestedAirline(code+"1")}), /[가-힣]/, code);
// Unknown and similar names stay as given.
for (const airline of ["Delta Air Lines", "Jin Airways X", "Lotus Air", "Tapestry Air"]) assert.equal(airlineLabel({airline}), airline);
assert.equal(airlineLabel({airline: null}), null);
assert.equal(airlineLabel({airline: " "}), null);
for (const file of ["page","next-flight","journey-summary","baggage-card","check-in-panel"])
  assert.doesNotMatch(fs.readFileSync(`app/${file}.tsx`, "utf8"), /\{(?:f|flight|row\.flight)\.airline\s*(?:\}|\|\||\?\?)/, file);
console.log("PASS airline names match on every screen and stored names stay unchanged");
