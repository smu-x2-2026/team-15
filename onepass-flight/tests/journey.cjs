// node tests/journey.cjs — in-memory storage and mocked provider only.
const ts=require("typescript"), fs=require("node:fs"), assert=require("node:assert/strict");
const compile=(mod,path)=>mod._compile(ts.transpileModule(fs.readFileSync(path,"utf8"),{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}
}).outputText,path);
require.extensions[".ts"]=compile;
require.extensions[".tsx"]=compile;
const {examples}=require("../lib/examples");
const {snapshot,savedTrips,flightId,remember,forget,storageKey,bookingKey,readTrip,StaleTrip}=require("../app/trip-data");
const {nextDeparture}=require("../lib/next-flight");
const {departureInstant}=require("../lib/check-in-time");
const {requestUpdate,revisedClock,simulateUpdate,refreshable,disruption}=require("../lib/flight-updates");
const {Upcoming}=require("../app/next-flight");
const {Alerts,FlightUpdates}=require("../app/flight-updates");
const {renderToStaticMarkup}=require("react-dom/server");
const {createElement}=require("react");
const render=(c,p)=>renderToStaticMarkup(createElement(c,p));
const mem=new Map();
Object.defineProperty(globalThis,"localStorage",{value:{
  getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)
}});
const legs=examples[0].legs.map(l=>({...l,id:flightId(l.flight)}));
const {JourneySummary}=require("../app/journey-summary");
const weightNotice="라이언에어 개인 소지품 무게는 별도 확인이 필요해요.";
const comparison=render(JourneySummary,{segments:legs});
assert.ok(comparison.includes(weightNotice));
assert.ok(comparison.indexOf(weightNotice)<comparison.indexOf("무료 위탁 수하물"));
const jejuLegs=examples[1].legs.map(l=>({...l,id:flightId(l.flight)}));
const twFlight={...jejuLegs[0].flight,number:"TW703",airline:"T'Way Air"};
const twSummary=fare=>render(JourneySummary,{segments:[{id:flightId(twFlight),flight:twFlight,fare}]});
const smart=twSummary("smart");
const twCabin="기내 가방 1개 + 개인 소지품 1개(면세품 포함) · 합계 10kg 이내";
const twSize="세 변 합 115cm 이내 · 각 변 55×40×20cm 이내";
assert.ok(smart.includes(`>${twCabin}</dd>`) && smart.includes(`>${twCabin}</p>`));
assert.equal(smart.split(twSize).length,3);
assert.ok(smart.includes("총 15 kg 이내") && smart.includes("세 변 합 203 cm 이내"));
assert.ok(!twSummary("business").includes("면세품 포함"));
assert.ok(!render(JourneySummary,{segments:jejuLegs}).includes(weightNotice));
const f=legs[0].flight;
assert.deepEqual(legs.map(({flight:g})=>g.departure.code+"-"+g.arrival.code),
  ["ICN-CDG","PRG-LGW","STN-OPO","LIS-BCN","BCN-WAW","WAW-ICN"]);
assert.match(legs[2].flight.arrival.name,/포르투 프란시스쿠/);
assert.match(legs[3].flight.arrival.name,/바르셀로나 엘프라트/);
const at=departureInstant(f.departure);
const original=snapshot(legs,false);
localStorage.setItem(storageKey,JSON.stringify([original.token]));
const legacy=savedTrips()[0];
const after=remember(snapshot(legs.slice(1),false),legacy,"Europe");
assert.equal(after.length,1);
assert.equal(after[0].localId,legacy.localId);
assert.equal(nextDeparture(savedTrips(),at-1).next.flight.number,legs[1].flight.number);
assert.throws(()=>forget(legacy),StaleTrip);
const two=remember(original,undefined,"Other");
const keep=bookingKey(false,legs[1].id),remove=bookingKey(false,legs[0].id);
mem.set(keep,"one");mem.set(remove,"two");
forget(two[0]);
assert.equal(mem.get(keep),"one");assert(!mem.has(remove));
forget(after[0]);assert.equal(savedTrips().length,0);
assert.equal(readTrip(original.token).legs.length,6);
const changes=flight=>[{...legs[0],flight},...legs.slice(1)];
const next=(flight,now=at-1)=>nextDeparture([{legs:changes(flight),demo:false}],now).next;
const delay=simulateUpdate(f,"delay");
assert.equal(revisedClock(delay.departure),"2027-04-01 13:05");
assert.equal(next(delay,at+1).at,at+3600000);
assert.equal(next({...f,status:"Delayed"},at+1).flight.number,"KE901");
assert.match(render(Upcoming,{next:next(delay),now:at+1}),/60분 지연/);
assert.match(render(Upcoming,{next:next(delay),now:at+1}),/원래 예정 시각/);
assert.match(render(Upcoming,{next:next({...f,status:"Delayed"},at+1),now:at+1}),/재확인 필요/);
const cancelled=simulateUpdate(f,"cancel");
for(const status of ["Canceled","Cancelled","EnRoute","Approaching","Departed","Arrived"]) {
  assert.equal(next({...f,status}).flight.number,legs[1].flight.number);
}
assert.match(render(Alerts,{legs:changes(cancelled)}),/결항/);
assert.match(render(FlightUpdates,{legs,now:at-1}),/운항 정보 새로고침/);
assert.equal(refreshable({...f,status:"Manual"},at-1),false);
assert.equal(snapshot(changes(cancelled),false).legs[0].fare,legs[0].fare);
assert.equal(snapshot(changes(delay),false).legs[0].flight.departure.revisedUtc,delay.departure.revisedUtc);
async function mock(){
  process.env.AERODATABOX_API_KEY="fake";
  const {GET}=fs.existsSync("worker/flight.ts")?require("../worker/flight"):require("../app/api/flight/route");
  let failure=false,code="CDG";
  global.fetch=async url=>{
    if(String(url).startsWith("/api/flight?"))return GET(new Request("https://example.test"+url),"fake");
    if(failure)return new Response("",{status:429});
    return Response.json([{number:"KE 901",status:"Delayed",codeshareStatus:"IsOperator",
      departure:{airport:{iata:"ICN"},scheduledTime:{local:f.departure.scheduledLocal},
        revisedTime:{local:"2027-04-01 13:05+09:00",utc:"2027-04-01 04:05Z"}},
      arrival:{airport:{iata:code},scheduledTime:{local:f.arrival.scheduledLocal},
        revisedTime:{local:"2027-04-01 19:30+02:00"}}}]);
  };
  const signal=new AbortController().signal;
  const live=await requestUpdate(f,signal);
  assert.equal(disruption(live),"60분 지연");
  assert.equal(live.departure.revisedUtc,"2027-04-01 04:05Z");
  assert.equal(revisedClock(live.arrival),"2027-04-01 19:30");
  const saved=remember(snapshot(changes(live),false))[0];
  assert.equal(saved.legs[0].id,legs[0].id);
  assert.equal(saved.legs[0].fare,legs[0].fare);
  assert.equal(saved.legs[1].id,legs[1].id);
  code="LIS";await assert.rejects(requestUpdate(live,signal),/구간/);
  failure=true;await assert.rejects(requestUpdate(live,signal),/한도/);
  assert.equal(savedTrips()[0].token,saved.token);
  console.log("PASS migration, edit, deletion, stale edits, booking links, delay, cancellation, rendering, API refresh, mismatch and quota failure");
}
mock().catch(error=>{console.error(error);process.exitCode=1;});
const {OfficialStatus}=require("../app/official-status");
const info=opts=>render(OfficialStatus,{flight:{...f,checkedAt:"2026-12-28T00:26:20Z",...opts},notice:true,demo:false});
for(const code of ["KE","7C","TW","OZ","LJ","UA","DL","AF","BA","LO","TP","CX","UAL"]) {
  const html=info({number:code+"123"});
  assert.match(html,/href="https:/);
  assert.match(html,/noreferrer/);
  assert.match(html,/마지막 조회/);
  assert.match(html,/늦어질 수/);
}
assert.match(info({number:"UA3900",status:"Canceled"}),/united\.com/);
assert.match(info({number:"DL88",codeshare:true}),/실제 운항사/);
assert.doesNotMatch(info({status:"Manual"}),/마지막 조회/);
assert.doesNotMatch(render(OfficialStatus,{flight:f,demo:true}),/마지막 조회/);
assert.match(info({number:"XX123"}),/등록되지/);
assert.match(info({checkedAt:""}),/조회 기록 없음/);
console.log("PASS airline links, timestamps, manual and demo exclusions, warning and fallback");

const routes={
  "KE": "www.koreanair.com/flight-status",
  "7C": "www.jejuair.net/ko/prepare/flight/viewScheduleInfo.do?index=2",
  "TW": "www.trinityairways.com/app/serviceInfo/flightStatus",
  "OZ": "www.koreanair.com/flight-status",
  "LJ": "www.jinair.com/ready/flight?directID=flightCont02",
  "UA": "www.united.com/en/us/flightstatus",
  "DL": "www.delta.com/flightstatus/",
  "AF": "wwws.airfrance.fr/en/flight-status",
  "BA": "www.britishairways.com/travel/flightstatus/public/en_us",
  "LO": "www.lot.com/us/en/flight-status",
  "TP": "www.flytap.com/en-us/flight-information",
  "CX": "www.cathaypacific.com/cx/ko_KR/prepare-trip/flight-status.html"
};
assert.equal(Object.keys(routes).length,12);
for(const [code,path] of Object.entries({...routes,AAR:routes.OZ,JNA:routes.LJ,JJA:routes["7C"]})){
  const html=info({number:code+"123"});
  assert.equal(html.match(/href="([^"]+)"/)[1],"https://"+path);
  assert.match(html,/공식 출도착 조회/);
  assert.match(html,/조회 화면이 열리지/);
}
assert.match(info({number:"LJ123"}),/ready\/flightNumberInquiry/);
assert.doesNotMatch(info({number:"LJ123"}),/ready\/flightInfo/);
assert.match(info({number:"OZ8911"}),/새로 안내된 KE/);
assert.ok(examples.every(t=>t.legs.every(l=>!/^OZ/.test(l.flight.number))));
const domestic=examples.find(t=>t.name==="국내 3구간");
assert.equal(snapshot(domestic.legs,true).legs[0].flight.number,"KE1013");
console.log("PASS all 12 primary status destinations and fallback links");
