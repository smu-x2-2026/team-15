// Highlight only a trip in progress, using the calendar day at each departure airport.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = require.extensions[".tsx"] = (mod, path) => mod._compile(
  ts.transpileModule(fs.readFileSync(path, "utf8"), {compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText, path);
const { renderToStaticMarkup } = require("react-dom/server");
const { createElement } = require("react");
const { tripDays, focusRow, dayLabel } = require("../lib/trip-day");
const { nextDeparture } = require("../lib/next-flight");
const { simulateUpdate } = require("../lib/flight-updates");
const { OfficialStatus } = require("../app/official-status");
const { examples } = require("../lib/examples");
const trip = name => examples.find(t => t.name === name).legs.map(l => l.flight);
const at = (flights, time) => {
  const now = Date.parse(time);
  const next = nextDeparture([{legs: flights.map(flight => ({flight})), demo: true}], now).next?.flight;
  const states = tripDays(flights, now, next);
  return [states.join(), focusRow(states)];
};
const europe = trip("유럽 한 달 여행"), jeju = trip("제주 왕복"), portugal = trip("포르투갈 여행");

// Before the first day and after the last arrival nothing is marked.
assert.deepEqual(at(europe, "2027-03-31T12:00+09:00"), [",,,,,", -1]);
assert.deepEqual(at(europe, "2027-05-01T10:00+09:00"), [",,,,,", -1]);
assert.deepEqual(tripDays(jeju, 0, jeju[0]), ["", ""]);
// Two flights on one day, then the first one leaves, then only the last is in the air overnight.
assert.deepEqual(at(europe, "2027-04-30T07:30+02:00"), ["past,past,past,past,today,today", 4]);
assert.deepEqual(at(europe, "2027-04-30T11:00+02:00"), ["past,past,past,past,departed,today", 5]);
assert.deepEqual(at(europe, "2027-05-01T09:59+09:00"), ["past,past,past,past,past,departed", 5]);
// No flight today: the next one is marked instead.
assert.deepEqual(at(europe, "2027-04-15T12:00+01:00"), ["past,past,next,,,", 2]);
// The day changes at local midnight of the departure airport, not in Korea or UTC.
assert.deepEqual(at(jeju, "2027-02-11T23:59+09:00"), [",", -1]);
assert.deepEqual(at(jeju, "2027-02-12T00:00+09:00"), ["today,", 0]);
assert.deepEqual(at(europe, "2027-04-11T23:59+02:00"), ["past,next,,,,", 1]);
assert.deepEqual(at(europe, "2027-04-12T00:00+02:00"), ["past,today,,,,", 1]);
assert.deepEqual(at(portugal, "2027-02-12T17:45+01:00"), ["departed,today", 1]);

// Delay past the planned time still waits to board; a cancelled flight is never "boarding today".
const change = kind => jeju.map((f, i) => i ? simulateUpdate(f, kind) : f);
assert.deepEqual(at(change("delay"), "2027-02-15T18:00+09:00"), ["past,today", 1]);
assert.deepEqual(at(change("cancel"), "2027-02-15T12:00+09:00"), [",", -1]);
const late = {...jeju[1], status: "Delayed"};
assert.deepEqual(at([jeju[0], late], "2027-02-15T18:00+09:00"), ["past,today", 1]);
assert.deepEqual(at([{...jeju[0], status: "Arrived"}, jeju[1]], "2027-02-12T09:30+09:00"), ["past,next", 1]);

// One highlight at a time: it follows the clock from the first flight of the day to the second.
const labels = (flights, time) => {
  const now = Date.parse(time);
  const next = nextDeparture([{legs: flights.map(flight => ({flight})), demo: true}], now).next?.flight;
  const states = tripDays(flights, now, next), main = focusRow(states);
  return flights.map((f, i) => (i === main ? "*" : "") + dayLabel(states[i], i === main, f, now)).slice(-2);
};
assert.deepEqual(labels(europe, "2027-04-30T07:30+02:00"), ["*오늘 10:30 출발", "오늘 일정"]);
assert.deepEqual(labels(europe, "2027-04-30T10:29+02:00"), ["*오늘 10:30 출발", "오늘 일정"]);
assert.deepEqual(labels(europe, "2027-04-30T10:30+02:00"), ["출발 시각 지남", "*오늘 16:10 출발"]);
assert.deepEqual(labels(europe, "2027-04-30T14:00+02:00"), ["지난 일정", "*오늘 16:10 출발"]);
assert.deepEqual(labels(europe, "2027-04-30T17:00+02:00"), ["지난 일정", "*출발 시각 지남"]);
assert.deepEqual(labels(jeju, "2027-02-13T12:00+09:00"), ["지난 일정", "*다음 항공편"]);
assert.deepEqual(labels(change("delay"), "2027-02-15T18:00+09:00"), ["지난 일정", "*오늘 18:30 출발"]);
// No new time, or a new time after midnight: never print a wrong "today" time.
assert.deepEqual(labels([jeju[0], late], "2027-02-15T18:00+09:00"), ["지난 일정", "*오늘 탑승"]);
const overnight = {...late, departure: {...late.departure, revisedLocal: "2027-02-16T00:30+09:00"}};
assert.deepEqual(labels([jeju[0], overnight], "2027-02-15T18:00+09:00"), ["지난 일정", "*오늘 탑승"]);

// Missing times are left plain instead of guessed.
const unknown = {...jeju[0], departure: {...jeju[0].departure, scheduledLocal: null}};
assert.deepEqual(at([unknown, jeju[1]], "2027-02-15T12:00+09:00"), [",today", 1]);
const noArrival = {...jeju[0], arrival: {...jeju[0].arrival, scheduledLocal: null}};
assert.deepEqual(at([noArrival, jeju[1]], "2027-02-12T20:00+09:00"), ["departed,", 0]);
assert.deepEqual(at([noArrival, jeju[1]], "2027-02-13T01:00+09:00"), ["past,next", 1]);

// A closed row hides the lookup link but keeps the shared-flight warning.
const brief = flight => renderToStaticMarkup(createElement(OfficialStatus, {flight, demo: true, brief: true}));
assert.equal(brief(jeju[0]), "");
assert.match(brief({...jeju[0], codeshare: true}), /공동운항편/);
assert.doesNotMatch(brief({...jeju[0], codeshare: true}), /출도착 조회/);
console.log("PASS trip days, local midnight, overnight, delay, cancellation, missing times and closed rows");
