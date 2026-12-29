import type { Airport, Flight, FlightResponse } from "./flight";
import { departureInstant, localTimeBeforeDeparture } from "./check-in-time";
import { examples } from "./examples";

export type Details = {
  from?:string; to?:string; start?:string; end?:string; endDay?:string;
  airline?:string; offset?:string;
};
const airports = new Map<string,Airport>();
// Keep Heathrow available when editing trips saved before the example changed.
airports.set("LHR",{code:"LHR",icao:"EGLL",name:"런던 히스로",location:{lat:51.47,lon:-0.45},scheduledLocal:null});
for (const {legs} of examples) {
  for (const {flight} of legs) {
    for (const airport of [flight.departure,flight.arrival]) airports.set(airport.code,airport);
  }
}
const airlines:Record<string,string>={
  KE:"대한항공", OZ:"아시아나항공", "7C":"제주항공", TW:"TW", LJ:"진에어", ZE:"이스타항공", RF:"에어로케이", YP:"에어프레미아", BX:"에어부산", RS:"에어서울", AF:"Air France",
  BA:"British Airways", TP:"TAP Air Portugal", LO:"LOT Polish Airlines",
  U2:"easyJet", FR:"Ryanair",
  VJ:"비엣젯항공", VN:"베트남항공", SQ:"싱가포르항공", MM:"피치항공",
};
export const suggestedAirline=(number:string)=>airlines[number.replace(/\s/g,"").toUpperCase().slice(0,2)]??"";
export const airportList=Array.from(airports.values());

export function place(code:string):Airport {
  const a=airports.get(code);
  return {code,name:a?.name??code,icao:a?.icao??null,location:a?.location??null,scheduledLocal:null};
}

export function hasZone(code:string) {
  return !!localTimeBeforeDeparture({...place(code),scheduledUtc:"2026-01-01T00:00Z"},0);
}

// Resolve local wall time against the departure airport, including summer time.
// Reject skipped or repeated wall times instead of silently guessing an instant.
function stamp(airport:Airport, day:string, time:string, offset?:string) {
  const local=day+"T"+time;
  const wall=Date.parse(local+"Z");
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0,16)!==local) return false;
  airport.scheduledLocal=local;
  if (!hasZone(airport.code)) {
    if (offset) airport.scheduledLocal+=offset;
    return true;
  }
  const matches=new Set<number>();
  for (const h of [-24,24]) {
    const probe=wall+h*3600000;
    airport.scheduledUtc=new Date(probe).toISOString();
    const localProbe=localTimeBeforeDeparture(airport,0)!;
    const instant=wall+probe-Date.parse(localProbe.replace(" ","T")+"Z");
    airport.scheduledUtc=new Date(instant).toISOString();
    if (localTimeBeforeDeparture(airport,0)===local.replace("T"," ")) matches.add(instant);
  }
  if (matches.size!==1) return false;
  airport.scheduledUtc=new Date([...matches][0]).toISOString();
  return true;
}

export function manualFlight(number:string, date:string, details:Details):FlightResponse {
  const {from="",to="",start,end,endDay,offset}=details;
  if (![from,to].every(c=>/^[A-Z]{3}$/.test(c)) || from===to)
    return {error:"서로 다른 출발·도착 공항을 영문 3자리로 입력하세요. 예: ICN, CDG"};
  const departure=place(from),arrival=place(to);
  if (!start || !stamp(departure,date,start,offset))
    return {error:"출발 공항의 현지 시각을 확인하세요. 서머타임 전환으로 모호한 시각은 등록할 수 없어요."};
  if (end || endDay) {
    if (!end || !stamp(arrival,endDay||date,end))
      return {error:"도착 공항의 현지 날짜와 시각을 확인하세요."};
    if (departureInstant(arrival)<=departureInstant(departure))
      return {error:"도착이 출발보다 늦어야 해요. 다음 날 도착하면 도착일을 바꿔 주세요."};
  }
  const flight:Flight={number,departureDate:date,departure,arrival,airline:details.airline?.trim()||suggestedAirline(number)||null,
    status:"Manual",checkedAt:"",codeshare:null};
  return {flight};
}
