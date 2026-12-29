// Vietjet, Vietnam Airlines, Singapore Airlines and Peach between Korea and one country each.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = require.extensions[".tsx"] = (mod, path) => mod._compile(
  ts.transpileModule(fs.readFileSync(path, "utf8"), {compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
  }}).outputText, path);
const { createElement } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { limits, options, summarize } = require("../lib/baggage-rules");
const { parseTicket } = require("../lib/ticket-parser");
const { officialCheckIn } = require("../lib/booking");
const { assess } = require("../app/bag-check");
const { checkInRule } = require("../app/check-in-panel");
const { JourneySummary } = require("../app/journey-summary");

const icao = {ICN:"RKSI", PUS:"RKPK", SGN:"VVTS", HAN:"VVNB", SIN:"WSSS", KIX:"RJBB", OKA:"ROAH", BKK:"VTBS", TPE:"RCTP", LAX:"KLAX"};
const at = (code, known) => ({code, icao:known ? icao[code] : null, name:code, scheduledLocal:"2027-02-01T10:00", location:null});
const leg = (number, from, to, fare="", known=true, extra={}) => ({id:number, fare, flight:{number, airline:null, departureDate:"2027-02-01",
  departure:at(from,known), arrival:at(to,known), status:null, codeshare:false, checkedAt:"", ...extra}});
const bag = (kg,h,w,d,mode="cabin") => ({mode,kg:String(kg),h:String(h),w:String(w),d:String(d)});

// number, route, fare: cabin kg, checked total, checked pieces, kg per bag, size of a checked bag
for (const [number,from,to,fare,...want] of [
  ["VJ861","ICN","SGN","eco",7,0,Infinity,Infinity,null], ["VJ861","ICN","SGN","deluxe",7,20,Infinity,Infinity,null],
  ["VJ861","SGN","ICN","skyboss",10,30,Infinity,Infinity,null], ["VN417","ICN","HAN","economy",10,Infinity,1,23,158],
  ["SQ607","ICN","SIN","lite",7,25,Infinity,Infinity,null], ["SQ607","SIN","ICN","value",7,25,Infinity,Infinity,null],
  ["SQ607","ICN","SIN","standard",7,30,Infinity,Infinity,null], ["SQ607","ICN","SIN","flexi",7,30,Infinity,Infinity,null],
  ["MM706","ICN","KIX","minimum",7,Infinity,0,20,203], ["MM706","ICN","KIX","standard",7,Infinity,1,20,203],
  ["MM706","OKA","ICN","standard-plus",7,Infinity,1,20,203],
]) for (const known of [true,false]) {
  const r = limits(leg(number,from,to,fare,known));
  assert.deepEqual([r.kg,r.total,r.pieces,r.perBag,r.holdSize], want, number+fare);
  assert.ok(r.count===1 && r.personalItem);
}
// Routes that were not read, codeshares and cancelled flights get no answer.
for (const s of [leg("VJ801","BKK","SGN"),leg("VJ861","ICN","TPE"),leg("SQ12","SIN","LAX"),leg("SQ607","ICN","BKK"),leg("MM1","KIX","OKA"),
  leg("VN417","ICN","HAN","",true,{codeshare:true}),leg("VN417","ICN","HAN","",true,{status:"Canceled"})]) assert.equal(options(s.flight).length,0,s.id);

// Vietjet adds both bags together. Singapore Airlines weighs the main bag alone.
const small = bag(2,30,20,10), vj = leg("VJ861","ICN","SGN","eco"), sq = leg("SQ607","ICN","SIN","lite");
assert.equal(assess(vj,[bag(5,56,36,23),small],true).label,"가능");
assert.equal(assess(vj,[bag(6,56,36,23),small],true).label,"기준 초과");
assert.equal(assess(vj,[bag(5,55,40,20)],true).label,"기준 초과");
assert.equal(assess(sq,[bag(7,55,40,20),small],true).label,"가능");
assert.equal(assess(sq,[bag(7.5,55,40,20)],true).label,"기준 초과");
// Only the sum of the sides counts where the airline publishes only the sum.
assert.equal(assess(sq,[bag(7,60,35,20)],true).label,"가능");
assert.match(assess(sq,[bag(7,60,36,20)],true).notes.join(),/세 변 합 115 cm 기준/);
assert.equal(assess(leg("MM706","ICN","KIX","standard"),[bag(20,80,70,53,"hold")],false).label,"가능");
assert.equal(assess(leg("MM706","ICN","KIX","minimum"),[bag(5,50,40,20,"hold")],false).label,"미포함");
assert.equal(assess(sq,[bag(20,70,50,30,"hold")],false).label,"확인 필요");
assert.match(summarize([limits(sq)]).size,/세 변 합 115 cm/);
assert.match(summarize([limits(sq),limits(vj)]).size,/55 × 36 × 20 cm/);

const rule = s => checkInRule(s.flight);
assert.deepEqual([rule(leg("VN417","ICN","HAN"))].map(r=>[r.opens,r.closesOnline,r.closesCounter]),[[1440,60,50]]);
assert.deepEqual([rule(sq)].map(r=>[r.opens,r.closesOnline,r.closesCounter]),[[2880,90,null]]);
assert.deepEqual([rule(vj)].map(r=>[r.opens,r.closesOnline,r.closesCounter]),[[null,null,60]]);
assert.match(rule(leg("VJ862","SGN","ICN")).note,/A4/);
assert.equal(rule(leg("MM706","ICN","KIX")),null);
assert.equal(rule(leg("SQ12","SIN","LAX")),null);
assert.equal(officialCheckIn(sq.flight).name,"싱가포르항공");
assert.equal(officialCheckIn(leg("MM706","ICN","KIX").flight),null);

assert.deepEqual(parseTicket("SQ607 2027-02-01\nECONOMY LITE\nVJ861 2027-02-03\nDELUXE\nMM706 2027-02-05\nSTANDARD PLUS").map(t=>[t.number,t.fare]),
  [["SQ607","lite"],["VJ861","deluxe"],["MM706","standard-plus"]]);
assert.deepEqual(parseTicket("MM706 2027-02-05\nSTANDARD").map(t=>t.fare),["standard"]);
assert.deepEqual(parseTicket("SQ607 2027-02-05\nPREMIUM ECONOMY STANDARD").map(t=>t.fare),[""]);

const html = renderToStaticMarkup(createElement(JourneySummary,{segments:[vj,leg("SQ607","SIN","ICN","standard")]}));
assert.match(html,/싱가포르항공 개인 소지품 무게는 별도 확인/);
assert.doesNotMatch(html,/아직 지원하지 않는 구간|undefined|NaN|Infinity/);
console.log("PASS Vietjet, Vietnam Airlines, Singapore Airlines and Peach rules, routes, bags, check-in and tickets");
