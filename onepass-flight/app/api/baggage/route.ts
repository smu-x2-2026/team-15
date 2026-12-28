import type { Airport, Flight } from "../../../lib/flight";
import { unconfirmed } from "../../../lib/airline-rules";
import { limits, options, summarize } from "../../../lib/baggage-rules";
import { airlineSource, checkedNote } from "../../../lib/baggage-source";
import { policy } from "../../../lib/extra-airlines";
import { place, suggestedAirline } from "../../../lib/manual-flight";
import { airlineCode } from "../../../lib/ticket-parser";

// Airlines publish no baggage API. This one answers from data/, which is compared with their official pages.
function reply(body:unknown, status=200) {
  // JSON has no Infinity, so "no limit" is sent as null.
  return new Response(JSON.stringify(body,(_,value)=>value===Infinity?null:value),
    {status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
}
function airport(code:string, icao:string):Airport|null {
  if (!/^[A-Z0-9]{3,4}$/.test(code) || (icao && !/^[A-Z0-9]{4}$/.test(icao))) return null;
  const known = place(code);
  return {...known,icao:icao||known.icao};
}

export async function GET(request:Request) {
  const params = new URL(request.url).searchParams;
  const read = (key:string)=>(params.get(key)??"").trim();
  const upper = (key:string)=>read(key).toUpperCase().replace(/\s+/g,"");
  const number = upper("number"), date = read("date"), fare = read("fare");
  const departure = airport(upper("from"),upper("fromIcao")), arrival = airport(upper("to"),upper("toIcao"));
  const day = Date.parse(date+"T00:00:00Z");
  if (!/^(?:[A-Z0-9]{2}|[A-Z]{3})\d{1,4}[A-Z]?$/.test(number) || /^\d+$/.test(number) ||
      !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(day) || !new Date(day).toISOString().startsWith(date) ||
      !departure || !arrival || departure.code===arrival.code)
    return reply({error:"편명, 출발일, 출발·도착 공항을 확인하세요. 예: ?number=7C102&date=2026-12-30&from=CJU&to=GMP&fare=standard"},400);

  const flight:Flight = {number,departureDate:date,departure,arrival,airline:read("airline").slice(0,128)||suggestedAirline(number)||null,
    status:null,codeshare:null,checkedAt:""};
  const seats = options(flight).map(({id,label})=>({id,label}));
  const pending = unconfirmed.find(({code})=>code===airlineCode(number));
  if (!seats.length) return reply({
    error:pending?.reason??"이 항공사나 노선의 규정은 아직 없어요. 예약 내역을 확인하세요.",
    airline:pending?.name??flight.airline,source:pending?.source??null,
  },404);

  const source = airlineSource(flight);
  const info = policy(flight);
  const base = {airline:source?.name??flight.airline,region:info?.region??null,seats,
    sources:Object.values(source?.sources??{}),verifiedAt:source?.verifiedAt??null,aiCheckedAt:source?.aiCheckedAt??null,
    checked:checkedNote(flight),note:info?.note??null};
  if (!fare) return reply({...base,seat:null,rule:null});
  const seat = seats.find(({id})=>id===fare);
  if (!seat) return reply({...base,error:"이 노선에 없는 좌석이에요. seats의 id를 사용하세요."},400);
  const rule = limits({id:"",flight,fare});
  if (!rule) return reply({...base,error:"공항 정보가 부족해 위탁 기준을 확인할 수 없어요."},422);
  const {cabin,size,extra,checked,noBag,checkedSize} = summarize([rule]);
  return reply({...base,seat,summary:{cabin:`${cabin} · ${size}`,personalItem:extra,checked:noBag?checked:`${checked} · ${checkedSize}`},rule});
}
