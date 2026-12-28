// Seat chosen before lookup must resolve to the right rule for each route.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = require.extensions[".tsx"] = (mod, path) => mod._compile(
  ts.transpileModule(fs.readFileSync(path, "utf8"), {compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
  }}).outputText, path);
const { seatFor, limits } = require("../app/journey-summary");
const { fareChoices } = require("../lib/ticket-parser");
const { examples } = require("../lib/examples");
const flights = examples.flatMap(t => t.legs.map(l => l.flight));
const pick = number => flights.find(f => f.number === number);
const jeju = pick("7C102"), paris = pick("KE901"), domestic = pick("KE1013");
const newYork = {...paris, arrival: {...paris.arrival, code: "JFK", icao: "KJFK"}};

assert.equal(seatFor(jeju, "standard"), "standard");
assert.equal(limits({id: "", flight: jeju, fare: seatFor(jeju, "standard")}).total, 15);
assert.equal(seatFor(paris, "saver"), "saver");
assert.equal(seatFor(paris, "cabin"), "economy");
assert.equal(seatFor(domestic, "cabin"), "economy");
// Saver and other economy fares differ to the Americas, so never guess.
assert.equal(seatFor(newYork, "cabin"), null);
assert.equal(seatFor(domestic, "first"), null);
assert.equal(seatFor(jeju, "other"), "");
assert.equal(seatFor({...paris,number:"BA861",airline:"British Airways"}, ""), "");
assert.equal(seatFor({...jeju, status: "Canceled"}, "standard"), "standard");
for (const t of examples) for (const l of t.legs) assert.equal(seatFor(l.flight, l.fare), l.fare);
for (const n of ["KE1", "7C1", "AF1", "TW1", "LJ1","U21","FR1","TP1","LO1"]) assert.ok(fareChoices(n).length, n);
console.log("PASS seat-first choices, uncertain seats, unsupported and cancelled flights");
