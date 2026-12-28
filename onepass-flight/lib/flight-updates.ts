import type { Airport, Flight, FlightResponse } from "./flight";
import { departureInstant, localTimeBeforeDeparture } from "./check-in-time";

export const cancelled=(f:Flight)=>/^cancelled$|^canceled$/i.test(f.status??"");
export const airborne=(f:Flight)=>/^(departed|enroute|approaching|arrived|diverted|landed|inair)$/i.test(f.status??"");
export const uncertainCancel=(f:Flight)=>/^cancelleduncertain$|^canceleduncertain$/i.test(f.status??"");
export function revisedInstant(a:Airport) {
  return departureInstant({...a,scheduledLocal:a.revisedLocal??null,scheduledUtc:a.revisedUtc??null});
}
export function effectiveAt(a:Airport) {
  const estimate=revisedInstant(a);
  return Number.isFinite(estimate)?estimate:departureInstant(a);
}
export function revisedClock(a:Airport) {
  if (!a.revisedLocal&&!a.revisedUtc) return null;
  const revised={...a,scheduledLocal:a.revisedLocal??null,scheduledUtc:a.revisedUtc??null};
  return a.revisedLocal?.slice(0,16).replace("T"," ") ?? localTimeBeforeDeparture(revised,0);
}
export function delayMinutes(f:Flight) {
  return Math.round((revisedInstant(f.departure)-departureInstant(f.departure))/60000);
}
export function disruption(f:Flight) {
  if (cancelled(f)) return "결항";
  if (uncertainCancel(f)) return "결항 여부 확인 필요";
  if (airborne(f)) return "";
  const delta=delayMinutes(f);
  if (delta>0) return delta+"분 지연";
  if (/^delayed$/i.test(f.status??"")) return "지연";
  if (delta<0) return Math.abs(delta)+"분 앞당김";
  return "";
}
export function checkedLabel(f:Flight) {
  const time=Date.parse(f.checkedAt);
  if (!Number.isFinite(time)) return "조회 기록 없음";
  return "마지막 조회 "+new Intl.DateTimeFormat("ko-KR",{year:"numeric",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(time)+" · 기기 시각";
}
export function refreshable(f:Flight,now:number) {
  if (f.status==="Manual" || /^(arrived|landed)$/i.test(f.status??"")) return false;
  const at=effectiveAt(f.departure);
  return !Number.isFinite(at)||at>=now-86400000;
}

function mergeAirport(old:Airport,updated:Airport):Airport {
  const hasPlan=!!(updated.scheduledLocal||updated.scheduledUtc);
  return {...old,...updated,icao:updated.icao??old.icao,location:updated.location??old.location,
    name:updated.name===updated.code?old.name:updated.name,
    scheduledLocal:hasPlan?updated.scheduledLocal:old.scheduledLocal,
    scheduledUtc:hasPlan?updated.scheduledUtc:old.scheduledUtc,
    revisedLocal:updated.revisedLocal??null,revisedUtc:updated.revisedUtc??null};
}

// Never substitute a different route, date or codeshare for a saved ticket.
export async function requestUpdate(f:Flight,signal:AbortSignal):Promise<Flight> {
  const query=new URLSearchParams({number:f.number,date:f.departureDate});
  const response=await fetch("/api/flight?"+query,{signal,cache:"no-store"});
  const data:FlightResponse=await response.json();
  if ("error" in data) throw new Error(data.error);
  const n=data.flight;
  if (!response.ok||n?.number!==f.number||n.departureDate!==f.departureDate||
      n.departure?.code!==f.departure.code||n.arrival?.code!==f.arrival.code)
    throw new Error("날짜나 운항 구간이 달라 항공권을 확인해 주세요.");
  if (!n.status && !n.departure.revisedLocal && !n.departure.revisedUtc)
    throw new Error("최신 상태가 제공되지 않았어요.");
  if ((!n.status || n.status==="Unknown") && disruption(f))
    throw new Error("변경된 운항 상태를 확인할 수 없어요.");
  return {...f,departure:mergeAirport(f.departure,n.departure),arrival:mergeAirport(f.arrival,n.arrival),
    status:n.status,checkedAt:n.checkedAt,codeshare:n.codeshare??f.codeshare};
}

export function simulateUpdate(f:Flight,kind:string):Flight {
  if (kind==="cancel") return {...f,status:"Canceled"};
  if (kind!=="delay") return f;
  const late=(a:Airport)=>{
    const planned=departureInstant(a);
    if (!Number.isFinite(planned)) return a;
    const shifted=new Date(planned+3600000).toISOString();
    const local=localTimeBeforeDeparture(a,-60)??(a.scheduledLocal ?
      new Date(Date.parse(a.scheduledLocal.slice(0,16).replace(" ","T")+"Z")+3600000).toISOString().slice(0,16) : null);
    return {...a,revisedUtc:shifted,revisedLocal:local};
  };
  return {...f,status:"Delayed",departure:late(f.departure),arrival:late(f.arrival)};
}
