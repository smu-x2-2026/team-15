// Check-in times of the airlines read on their own pages on 2026-12-28.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = require.extensions[".tsx"] = (mod, path) => mod._compile(
  ts.transpileModule(fs.readFileSync(path, "utf8"), {compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
  }}).outputText, path);
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { checkInRule, CheckInPanel } = require("../app/check-in-panel");
const { officialCheckIn } = require("../lib/booking");
const { OfficialStatus } = require("../app/official-status");
const { examples } = require("../lib/examples");
const { Upcoming } = require("../app/next-flight");

const icao = { GMP: "RKSS", CJU: "RKPC", ICN: "RKSI", PUS: "RKPK", CJJ: "RKTU", NRT: "RJAA", KIX: "RJBB", CDG: "LFPG", PVG: "ZSPD", SGN: "VVTS", BKK: "VTBS",
  LAX: "KLAX", GUM: "PGUM", SPN: "PGSN", TPE: "RCTP", DAD: "VVDN", SIN: "WSSS", ALA: "UAAA", UBN: "ZMCK" };
const flight = (number, from, to, extra) => ({ number, airline: null, departureDate: "2026-12-30", status: "Expected", codeshare: false, checkedAt: "2026-12-28T00:00:00Z",
  departure: { code: from, name: from, icao: icao[from], scheduledLocal: "2026-12-30 10:00+09:00", scheduledUtc: "2026-12-30 01:00Z" },
  arrival: { code: to, name: to, icao: icao[to], scheduledLocal: null }, ...extra });
const times = (...args) => { const r = checkInRule(flight(...args)); return r && [r.opens, r.closesOnline, r.closesCounter]; };

for (const [number, from, to, expected] of [
  ["AF1124", "CDG", "LIS", [1800, null, 40]],
  ["U28784", "PRG", "LGW", [43200, 120, null]],
  ["FR1275", "STN", "OPO", [4320, 120, null]],
  ["TP1036", "LIS", "BCN", [2160, null, 45]],
  ["LO97", "WAW", "ICN", [2160, 120, null]],
  ["7C101", "GMP", "CJU", [1440, 30, 30]], ["7C1101", "ICN", "NRT", [1440, 90, 60]], ["7C1102", "NRT", "ICN", [1440, 90, 60]],
  ["7C3401", "ICN", "SPN", [null, null, 60]], ["7C8501", "ICN", "PVG", [null, null, 60]], ["7C2602", "TPE", "ICN", [null, null, 60]],
  ["TW703", "GMP", "CJU", [1440, 35, 30]], ["TW401", "ICN", "CDG", [1440, 60, 50]], ["TW402", "CDG", "ICN", [1440, 60, 50]], ["TW172", "SGN", "ICN", [null, null, 50]],
  ["ZE201", "GMP", "CJU", [1440, 35, 30]], ["ZE601", "ICN", "NRT", [1440, 90, 60]], ["ZE562", "DAD", "ICN", [null, null, 60]], ["ZE872", "PVG", "ICN", [null, null, 60]], ["ZE512", "ALA", "ICN", [null, null, 60]],
  ["RF601", "CJJ", "CJU", [1440, 35, 20]], ["RF312", "CJJ", "NRT", [1440, 180, 60]], ["RF311", "NRT", "CJJ", [null, null, 60]],
  ["YP101", "ICN", "LAX", [null, 90, 60]], ["YP102", "LAX", "ICN", [null, 90, 60]], ["YP601", "ICN", "BKK", [null, 90, 60]], ["YP999", "ICN", "SIN", [null, null, 60]],
]) assert.deepEqual(times(number, from, to), expected, `${number} ${from}-${to}`);

// Typed-in flights have no ICAO code and still get the domestic times.
assert.deepEqual(times("ZE201", "GMP", "CJU", { departure: { code: "GMP", name: "" }, arrival: { code: "CJU", name: "" } }), [1440, 35, 30]);
assert.deepEqual(times("LJ6403", "GMP", "CJU"), [1440, 30, 30]);
assert.equal(times("LJ303", "ICN", "NRT"), null);
for (const number of ["BX8101", "RS901"]) assert.equal(times(number, "GMP", "CJU"), null, number);
for (const number of ["BX8101", "RS901"]) assert.equal(officialCheckIn(flight(number, "GMP", "CJU")), null, number);
assert.equal(times("ZE201", "GMP", "CJU", { codeshare: true }), null);
assert.equal(officialCheckIn(flight("ZE201", "GMP", "CJU", { codeshare: true })), null);
for (const number of ["ZE201", "RF601", "YP101"]) assert.match(officialCheckIn(flight(number, "ICN", "LAX")).href, /^https:\/\/(main\.eastarjet|www\.aerok|www\.airpremia)\.com\//);

const panel = (...args) => renderToStaticMarkup(createElement(CheckInPanel, { className: "", segments: [{ id: "1", flight: flight(...args) }] }));
const europe = examples.find(t => t.name === "유럽 한 달 여행");
const ryanair = europe.legs.find(l => l.flight.number === "FR1275").flight;
assert.equal(ryanair.departure.code + "-" + ryanair.arrival.code, "STN-OPO");
assert.equal(checkInRule(ryanair).reservedSeatOpens, 86400);
const details = renderToStaticMarkup(createElement(CheckInPanel, {className:"", segments:[{id:"1",flight:ryanair}]}));
assert.match(details, /사전 지정 시 시작.*2027-02-17 07:10.*무작위 배정 시 시작.*2027-04-15 08:10.*2027-04-18 06:10/);
const at = Date.parse(ryanair.departure.scheduledLocal);
const upcoming = hours => renderToStaticMarkup(createElement(Upcoming, {
  next:{flight:ryanair, at, journey:{demo:true}}, now:at-hours*3600000, uncertain:false
}));
assert.match(upcoming(100), /좌석 사전 지정 시 체크인 가능/);
assert.match(upcoming(48), /체크인 가능 시간/);
assert.match(upcoming(1), /마감 시각 지남/);
assert.match(panel("TP1036", "LIS", "BCN"), /출발 45분 전/);
assert.equal(times("FR1275", "STN", "OPO", {codeshare:true}), null);
assert.match(panel("ZE201", "GMP", "CJU"), /2026-12-29 10:00.*2026-12-30 09:25.*2026-12-30 09:30/);
assert.match(panel("ZE872", "PVG", "ICN"), /온라인 체크인이 안 돼요/);
const status = number => renderToStaticMarkup(createElement(OfficialStatus, { flight: flight(number, "GMP", "CJU"), demo: false }));
assert.match(status("ZE201"), /이스타항공 공식 출도착 조회/);
assert.match(status("RF601"), /에어로케이 공식 출도착 조회/);
assert.match(status("YP101"), /공식 링크가 등록되지 않았어요/);
console.log("PASS check-in times, restricted routes and official links");
