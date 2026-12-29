// /api/baggage answers from data/, the screen reads the same answer, and lookups respect the one-per-second limit.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = require.extensions[".tsx"] = (mod, path) => mod._compile(
  ts.transpileModule(fs.readFileSync(path, "utf8"), {compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText, path);
const { GET } = require("../app/api/baggage/route");
const { limits, options } = require("../lib/baggage-rules");
const { readRule } = require("../app/use-baggage");
const { examples } = require("../lib/examples");
const { fareChoices, parseTicket } = require("../lib/ticket-parser");
const { lookupFlight } = require("../lib/flight-lookup");

const ask = async query => {
  const response = await GET(new Request("https://example.test/api/baggage?" + new URLSearchParams(query)));
  return {status: response.status, ...await response.json()};
};
const trip = (number, from, fromIcao, to, toIcao, fare) => ask({number, date: "2027-02-01", from, fromIcao, to, toIcao, fare});

async function run() {
  // Expected numbers were read on the official pages listed in data/airlines.
  for (const [args, total, pieces, perBag] of [
    [["7C102", "CJU", "RKPC", "GMP", "RKSS", "standard"], 15, null, null],
    [["7C1101", "ICN", "RKSI", "NRT", "RJAA", "basic"], 0, null, null],
    [["7C1101", "ICN", "RKSI", "NRT", "RJAA", "biz-lite"], 30, null, null],
    [["7C3101", "ICN", "RKSI", "GUM", "PGUM", "biz-lite"], null, 2, 23],
    [["KE901", "ICN", "RKSI", "CDG", "LFPG", "prestige"], null, 2, 32],
    [["KE81", "ICN", "RKSI", "JFK", "KJFK", "economy"], null, 2, 23],
    [["TW101", "GMP", "RKSS", "CJU", "RKPC", "normal"], 20, null, null],
    [["ZE201", "GMP", "RKSS", "CJU", "RKPC", "special"], 15, null, null],
    [["ZE601", "ICN", "RKSI", "NRT", "RJAA", "special"], 0, null, null],
    [["RF601", "CJJ", "RKTU", "CJU", "RKPC", "standard"], 20, null, null],
    [["YP101", "ICN", "RKSI", "LAX", "KLAX", "standard"], null, 2, 23],
    [["YP731", "ICN", "RKSI", "NRT", "RJAA", "lite"], null, 1, 15],
  ]) {
    const answer = await trip(...args);
    assert.equal(answer.status, 200, args.join());
    assert.deepEqual([answer.rule.total, answer.rule.pieces, answer.rule.perBag], [total, pieces, perBag], args.join());
    assert.equal(answer.verifiedAt, null, "nobody has checked it by hand yet");
    assert.equal(answer.aiCheckedAt, "2026-12-29");
    assert.ok(answer.sources.length && answer.summary.cabin && answer.seat.label);
  }
  assert.equal((await trip("7C3101", "ICN", "RKSI", "GUM", "PGUM", "standard")).rule.holdSize, null);
  assert.match((await trip("YP731", "ICN", "RKSI", "NRT", "RJAA", "lite")).summary.personalItem, /50 × 30 × 20/);
  const ze = await trip("ZE201", "GMP", "RKSS", "CJU", "RKPC", "regular");
  const rf = await trip("RF609", "CJJ", "RKTU", "CJU", "RKPC", "standard");
  const yp = await trip("YP101", "ICN", "RKSI", "LAX", "KLAX", "standard");
  for (const answer of [ze, rf, yp]) assert.match(answer.summary.cabin, /세 변 합 115cm 이내/);
  assert.match(ze.summary.personalItem, /핸드백.*추가 휴대 가능/);
  assert.match(rf.summary.cabin, /추가 휴대품 · 합계 10kg/);
  assert.match(yp.summary.cabin, /개인 휴대품 1개 · 합계 10kg/);
  assert.match(yp.summary.personalItem, /세 변 합 100cm 이내/);
  assert.match((await trip("LO97", "WAW", "EPWA", "ICN", "RKSI", "standard")).summary.cabin, /세 변 합 118cm 이내/);

  // Without a seat the API lists them. Known airports need no ICAO code.
  const jin = await trip("LJ6403", "GMP", "RKSS", "CJU", "RKPC", "economy");
  assert.deepEqual([jin.rule.kg, jin.rule.total, jin.rule.holdSize], [12, 15, 203]);
  assert.match(jin.summary.personalItem, /1개 추가 가능 · 40 × 30 × 15 cm/);
  assert.equal((await trip("LJ6404", "CJU", "RKPC", "GMP", "RKSS", "economy")).rule.kg, 12);
  assert.equal((await trip("LJ303", "GMP", "RKSS", "PUS", "RKPK", "economy")).rule.kg, 10);
  const seats = await ask({number: "7c 102", date: "2026-12-30", from: "cju", to: "gmp"});
  assert.deepEqual([seats.status, seats.seats.length, seats.rule], [200, 3, null]);
  assert.equal((await trip("BX8101", "GMP", "RKSS", "PUS", "RKPK", "")).status, 404);
  assert.match((await trip("BX8101", "GMP", "RKSS", "PUS", "RKPK", "")).source, /airbusan/);
  assert.equal((await trip("YP731", "ICN", "RKSI", "XXX", "", "lite")).status, 404);
  assert.equal((await trip("7C102", "CJU", "RKPC", "GMP", "RKSS", "first")).status, 400);
  for (const bad of [{}, {number: "7C102", date: "2026-02-30", from: "CJU", to: "GMP"}, {number: "7C102", date: "2026-12-30", from: "CJU", to: "CJU"},
    {number: "7C102", date: "2026-12-30", from: "<b>", to: "GMP"}]) assert.equal((await ask(bad)).status, 400);

  // The answer must match what the bundled data says for every example flight.
  for (const {flight, fare} of examples.flatMap(t => t.legs)) {
    const rule = limits({id: "", flight, fare});
    if (!rule) continue;
    const {departure: d, arrival: a} = flight;
    const answer = await ask({number: flight.number, date: flight.departureDate, from: d.code, to: a.code, fare,
      ...(d.icao && {fromIcao: d.icao}), ...(a.icao && {toIcao: a.icao}), ...(flight.airline && {airline: flight.airline})});
    const clean = value => Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined));
    assert.deepEqual(readRule(answer), clean(rule), flight.number);
  }
  assert.equal(readRule({error: "x"}), null);

  // Seats asked before lookup are the ones the route offers.
  for (const [number, to, icao] of [["ZE601", "NRT", "RJAA"], ["RF601", "NRT", "RJAA"], ["YP731", "NRT", "RJAA"], ["7C1101", "NRT", "RJAA"]]) {
    const flight = {number, airline: null, departureDate: "2027-02-01", status: null, codeshare: false, checkedAt: "",
      departure: {code: "ICN", icao: "RKSI", name: "ICN", scheduledLocal: null}, arrival: {code: to, icao, name: to, scheduledLocal: null}};
    assert.deepEqual(options(flight).map(o => o.id).sort(), fareChoices(number).map(([id]) => id).sort(), number);
  }
  assert.deepEqual(parseTicket("항공편 RF 601\n출발일 2027-02-01\nBasic Lite")[0], {number: "RF601", date: "2027-02-01", fare: "basic-lite"});

  const times = [], replies = [200, 429, 200, 429];
  global.fetch = async () => { times.push(Date.now()); return new Response("{}", {status: replies.shift()}); };
  const signal = new AbortController().signal;
  const results = await Promise.all(["KE1", "KE2", "KE3"].map(n => lookupFlight(n, "2027-02-01", signal)));
  assert.equal(times.length, 4, "each limited lookup is retried once only");
  assert.ok(times.slice(1).every((t, i) => t - times[i] >= 1000), "lookups must be at least one second apart");
  assert.equal(results.filter(r => r.status === 429).length, 1);
  replies.push(429, 200);
  assert.equal((await lookupFlight("KE5", "2027-02-01", signal)).status, 200, "a retry can recover");
  const stopped = new AbortController();
  const waiting = lookupFlight("KE4", "2027-02-01", stopped.signal);
  stopped.abort();
  await assert.rejects(waiting);
  assert.equal(times.length, 6);
  // Shape of a real response from 2026-12-28, which named the wrong airline.
  process.env.AERODATABOX_API_KEY = "fake";
  const flightRoute = require("../app/api/flight/route");
  const askFlight = async () => (await flightRoute.GET(new Request("https://example.test/api/flight?number=YP101&date=2026-12-30"))).json();
  global.fetch = async () => Response.json([{number: "YP 101", status: "Expected", codeshareStatus: "Unknown", airline: {name: "Perimeter Aviation", iata: "YP"},
    departure: {airport: {iata: "ICN", icao: "RKSI", name: "Seoul Incheon"}, scheduledTime: {local: "2026-12-30 13:20+09:00", utc: "2026-12-30 04:20Z"}},
    arrival: {airport: {iata: "LAX", icao: "KLAX", name: "Los Angeles"}, scheduledTime: {local: "2026-12-30 07:20-08:00", utc: "2026-12-30 15:20Z"}}}]);
  const premia = (await askFlight()).flight;
  assert.equal(premia.airline, "Air Premia");
  assert.equal(limits({id: "", flight: premia, fare: "standard"}).pieces, 2);
  global.fetch = async () => { throw new DOMException("slow", "TimeoutError"); };
  assert.match((await askFlight()).error, /응답이 늦어요/);
  console.log("PASS baggage API values, bad input, same answer as the app, new airlines, lookup spacing and retry");
}
run().catch(error => { console.error(error); process.exitCode = 1; });
