import type { Airport, Flight } from "../lib/flight";
import { limits, options, summarize } from "../lib/baggage-rules";

export type Leg = { id: string; flight: Flight; fare: string };
export type SavedTrip = {
  demo:boolean; legs:Leg[]; savedAt:number; comparison:string[]; token:string;
};
export const prefix = "#trip=";
export const storageKey = "onepass.journeys.v1";
export function flightId(f: Flight) {
  return [f.number, f.departureDate, f.departure.code, f.arrival.code].join("/");
}

export function comparison(legs:Leg[]) {
  const rules = legs.map(limits);
  const all = rules.flatMap(r=>r?[r]:[]);
  const format = (value:ReturnType<typeof summarize>) =>
    [value.cabin,value.size,value.extra,value.checked,value.noBag?"":value.checkedSize].filter(Boolean).join(" / ");
  return [
    all.length === legs.length ? format(summarize(all)) : "전체 기준 확인 필요",
    ...rules.map(r=>r ? format(summarize([r])) : "항공권 확인 필요")
  ];
}

function pack(a:Airport) {
  return [a.code,a.icao,a.name,a.scheduledLocal,a.scheduledUtc??null,a.location?.lat??null,a.location?.lon??null,
    ...(a.revisedLocal||a.revisedUtc?[a.revisedLocal??null,a.revisedUtc??null]:[])];
}
function check(ok:unknown): asserts ok {
  if (!ok) throw new Error("invalid trip");
}
function safeText(value:unknown, max=128):value is string {
  return typeof value==="string" && value.length<=max && !/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(value);
}
function airport(input:unknown):Airport {
  check(Array.isArray(input) && (input.length===7||input.length===9));
  const [code,icao,name,scheduledLocal,scheduledUtc,lat,lon,revisedLocal=null,revisedUtc=null]=input;
  check(safeText(code) && /^[A-Z0-9]{3,4}$/.test(code) && (icao===null || (safeText(icao)&&/^[A-Z0-9]{4}$/.test(icao))));
  check(safeText(name,200) && [scheduledLocal,scheduledUtc,revisedLocal,revisedUtc].every(d=>d===null || (safeText(d,48) && /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d/.test(d) && Number.isFinite(Date.parse(d.replace(" ","T"))))));
  check((lat===null && lon===null) || (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat)<=90 && Math.abs(lon)<=180));
  return {code,icao,name,scheduledLocal,scheduledUtc,revisedLocal,revisedUtc,location:lat===null?null:{lat,lon}};
}

export function readTrip(token:string):SavedTrip {
  check(token.length<=32000 && /^1\.[A-Za-z0-9_-]+$/.test(token));
  const binary=atob(token.slice(2).replaceAll("-","+").replaceAll("_","/"));
  const data=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0))));
  check(Array.isArray(data) && data.length===4);
  const [savedAt,demo,rows,stored]=data;
  check(Number.isSafeInteger(savedAt) && savedAt>0 && savedAt<8640000000000000 && typeof demo==="boolean");
  check(Array.isArray(rows) && rows.length>0 && rows.length<=64);
  check(Array.isArray(stored) && stored.length===rows.length+1 && stored.every(s=>safeText(s,450)));
  const legs=rows.map(row=>{
    check(Array.isArray(row) && row.length===9);
    const [number,departureDate,airline,codeshare,status,from,to,checkedAt,fare]=row;
    check(safeText(number) && /^[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/.test(number));
    check(safeText(departureDate) && /^\d{4}-\d\d-\d\d$/.test(departureDate) && new Date(departureDate).toISOString().startsWith(departureDate));
    check((airline===null||safeText(airline)) && (codeshare===null||typeof codeshare==="boolean"));
    check((status===null || (safeText(status,40) && /^[A-Z][A-Za-z]*$/.test(status))) && safeText(checkedAt,48) && safeText(fare,30));
    const flight:Flight={number,departureDate,airline,codeshare,status,departure:airport(from),arrival:airport(to),checkedAt};
    // Retain the purchased fare when live status temporarily disables comparison.
    check(!fare || options({...flight,status:null,codeshare:false}).some(o=>o.id===fare));
    return {id:flightId(flight),fare,flight};
  });
  check(new Set(legs.map(l=>l.id)).size===legs.length);
  return {savedAt,demo,legs,comparison:stored,token};
}

export function snapshot(legs:Leg[],demo:boolean) {
  const rows=legs.map(({flight:f,fare})=>[f.number,f.departureDate,f.airline,f.codeshare,f.status,pack(f.departure),pack(f.arrival),f.checkedAt,fare]);
  const bytes=new TextEncoder().encode(JSON.stringify([Date.now(),demo,rows,comparison(legs)]));
  check(bytes.length<24000);
  const token="1."+btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
  return readTrip(token);
}
// Local identifiers and names are never included in shared snapshots.
export type LocalTrip = SavedTrip & { localId:string; name:string };
export const localPrefix="#saved=";
export const editPrefix="#edit=";
export const bookingKey=(demo:boolean,id:string)=>"onepass.booking.v1."+(demo?"demo.":"trip.")+id;

function readLibrary() {
  const unreadable:unknown[]=[];
  const data:unknown=JSON.parse(localStorage.getItem(storageKey)??"[]");
  check(Array.isArray(data));
  const list:LocalTrip[]=data.flatMap((item,index)=>{
    try {
      // Older versions kept only the snapshot token. Reading never rewrites storage.
      if (typeof item==="string") {
        const trip=readTrip(item);
        return [{...trip,localId:"legacy-"+trip.savedAt+"-"+index,name:""}];
      }
      check(item && typeof item.token==="string" && typeof item.localId==="string" &&
        /^[a-z0-9-]{1,90}$/.test(item.localId) && typeof item.name==="string");
      return [{...readTrip(item.token),localId:item.localId,name:item.name.slice(0,50)}];
    } catch { unreadable.push(item);return []; }
  });
  return {list,unreadable};
}
export function savedTrips() {return readLibrary().list;}
export class StaleTrip extends Error {}
function latest(previous?:LocalTrip) {
  const {list,unreadable}=readLibrary();
  if (previous && !list.some(t=>t.localId===previous.localId && t.token===previous.token && t.name===previous.name))
    throw new StaleTrip();
  return {list,write:(trips:LocalTrip[])=>{
    localStorage.setItem(storageKey,JSON.stringify([...trips.map(({localId,name,token})=>({localId,name,token})),...unreadable]));
  }};
}
export function remember(trip:SavedTrip,previous?:LocalTrip,name="") {
  const {list,write}=latest(previous);
  const title=name.trim().slice(0,50);
  const same=previous??list.find(t=>t.name===title && t.demo===trip.demo &&
    JSON.stringify(t.legs)===JSON.stringify(trip.legs));
  const localId=same?.localId??crypto.randomUUID();
  const next=[{...trip,localId,name:title},...list.filter(t=>t.localId!==localId)];
  write(next);
  return next;
}
export function forget(trip:LocalTrip) {
  const {list,write}=latest(trip);
  const next=list.filter(t=>t.localId!==trip.localId);
  write(next);
  for (const leg of trip.legs) {
    if (!next.some(t=>t.demo===trip.demo && t.legs.some(l=>l.id===leg.id))) {
      localStorage.removeItem(bookingKey(trip.demo,leg.id));
    }
  }
  return next;
}

// Keep browser storage independent of browser compression support.
export async function shareToken(token:string) {
  if (typeof CompressionStream==="undefined" || typeof DecompressionStream==="undefined") return token;
  try {
    const bytes = Uint8Array.from(atob(token.slice(2).replaceAll("-","+").replaceAll("_","/")), c=>c.charCodeAt(0));
    const compressed = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
    const data = new Uint8Array(await new Response(compressed).arrayBuffer());
    const short = "z."+btoa(String.fromCharCode(...data)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
    return short.length<token.length ? short : token;
  } catch {return token;}
}

export async function openToken(token:string) {
  if (!token.startsWith("z.")) return readTrip(token);
  check(token.length<=32000 && /^z\.[A-Za-z0-9_-]+$/.test(token));
  const bytes = Uint8Array.from(atob(token.slice(2).replaceAll("-","+").replaceAll("_","/")), c=>c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  let data="";
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if(done) break;
      check(data.length+value.length<24000);
      data+=String.fromCharCode(...value);
    }
  } finally {await reader.cancel();}
  return readTrip("1."+btoa(data).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,""));
}
