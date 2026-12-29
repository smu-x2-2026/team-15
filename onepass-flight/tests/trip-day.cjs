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
const { tripDays, tripProgress, flown, focusRow, dayLabel } = require("../lib/trip-day");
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

// The plane on the row follows real time across time zones.
assert.deepEqual(["16:00", "16:10", "21:35"].map(time => flown(europe[5], Date.parse(`2027-04-30T${time}+02:00`))), [0, 0, 0.5]);
assert.equal(flown(europe[5], Date.parse("2027-05-02T00:00Z")), 1);
assert.equal(flown(noArrival, Date.now()), null);

// The whole trip as one line: planned days are counted, and the fill follows real time.
const progress = (flights, time) => {
  const now = Date.parse(time);
  const p = tripProgress(flights, now, nextDeparture([{legs: flights.map(flight => ({flight})), demo: true}], now).next?.flight);
  return p && [p.phase, p.day, p.total, Math.round(p.at * 100)];
};
assert.deepEqual(progress(europe, "2026-12-29T14:00+09:00"), ["before", 0, 31, 0]);
assert.deepEqual(progress(europe, "2027-04-01T08:00+09:00"), ["during", 1, 31, 0]);
assert.deepEqual(progress(europe, "2027-04-16T11:00+01:00"), ["during", 16, 31, 51]);
assert.deepEqual(progress(europe, "2027-04-30T07:30+02:00"), ["during", 30, 31, 97]);
assert.deepEqual(progress(europe, "2027-05-01T09:59+09:00"), ["during", 31, 31, 100]);
assert.deepEqual(progress(europe, "2027-05-01T10:00+09:00"), ["after", 31, 31, 100]);
// Ten days move a tenth of the line a day, whatever dates are entered.
const shift = (f, day) => ({...f, departureDate: day, departure: {...f.departure, scheduledLocal: day + "T09:00+09:00"}, arrival: {...f.arrival, scheduledLocal: day + "T10:00+09:00"}});
const ten = [shift(jeju[0], "2027-07-01"), shift(jeju[1], "2027-07-10")];
assert.deepEqual([2, 6, 10].map(d => progress(ten, `2027-07-${String(d).padStart(2, "0")}T09:00+09:00`)), [["during", 2, 10, 11], ["during", 6, 10, 55], ["during", 10, 10, 100]]);
// The day changes at midnight where the traveler is.
assert.equal(progress(europe, "2027-04-15T23:59+02:00")[1], 15);
assert.equal(progress(jeju, "2027-02-13T00:00+09:00")[1], 2);
// Flying west past midnight in Korea is still the same travel day.
assert.deepEqual([tripProgress(portugal, Date.parse("2027-02-12T17:45+01:00"), portugal[1])].map(p => [p.day, p.total, p.today])[0], [1, 1, "2027-02-12"]);
// A delayed return is not finished early, and a cancelled one asks to be checked.
assert.equal(progress(change("delay"), "2027-02-15T19:00+09:00")[0], "during");
assert.equal(progress([jeju[0], late], "2027-02-15T19:00+09:00")[0], "during");
assert.equal(progress(change("cancel"), "2027-02-15T20:00+09:00")[0], "check");
// One flight is not a trip span, and missing times are not guessed.
assert.equal(progress([jeju[0]], "2027-02-12T09:30+09:00"), null);
assert.equal(progress([unknown, jeju[1]], "2027-02-13T09:30+09:00"), null);
const openEnd = [jeju[0], {...jeju[1], arrival: {...jeju[1].arrival, scheduledLocal: null}}];
assert.equal(progress(openEnd, "2027-02-15T22:00+09:00")[0], "during");
assert.equal(progress(openEnd, "2027-02-16T00:10+09:00")[0], "after");

// A closed row hides the lookup link but keeps the shared-flight warning.
const brief = flight => renderToStaticMarkup(createElement(OfficialStatus, {flight, demo: true, brief: true}));
assert.equal(brief(jeju[0]), "");
assert.match(brief({...jeju[0], codeshare: true}), /공동운항편/);
assert.doesNotMatch(brief({...jeju[0], codeshare: true}), /출도착 조회/);
console.log("PASS trip days, local midnight, overnight, delay, cancellation, missing times and closed rows");
