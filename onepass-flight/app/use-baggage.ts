import { useEffect, useState } from "react";
import { limits, type Limits, type Segment } from "../lib/baggage-rules";

const openEnded = ["kg","pieces","total","perBag","eachCabin"] as const;
function query({flight:f,fare}:Segment) {
  const text = new URLSearchParams({number:f.number,date:f.departureDate,from:f.departure.code,to:f.arrival.code,fare});
  if (f.departure.icao) text.set("fromIcao",f.departure.icao);
  if (f.arrival.icao) text.set("toIcao",f.arrival.icao);
  if (f.airline) text.set("airline",f.airline);
  return text.toString();
}
export function readRule(body:unknown):Limits|null {
  const rule = (body as {rule?:Record<string,unknown>}|null)?.rule;
  if (!rule || typeof rule.count!=="number" || typeof rule.width!=="number" || typeof rule.depth!=="number") return null;
  const copy = {...rule};
  for (const key of openEnded) if (copy[key]===null) copy[key]=Infinity;
  return openEnded.every(key=>typeof copy[key]==="number" || (key==="eachCabin" && copy[key]===undefined)) ? copy as Limits : null;
}

// Uses the server's current rules. Offline or on failure the rules bundled with the app stay on screen.
export function useBaggage(segments:Segment[], active:boolean):Segment[] {
  const [rules,setRules] = useState<Record<string,Limits>>({});
  // Unsupported, cancelled and codeshare flights have no rule to ask for.
  const wanted = active ? [...new Set(segments.filter(s=>limits(s)).map(query))].join("\n") : "";
  useEffect(()=>{
    if (!wanted) return;
    const controller = new AbortController();
    void Promise.all(wanted.split("\n").map(async key=>{
      try {
        const response = await fetch("/api/baggage?"+key,{signal:controller.signal});
        const rule = response.ok ? readRule(await response.json()) : null;
        return rule ? [[key,rule] as const] : [];
      } catch {return [];}
    })).then(found=>{if (!controller.signal.aborted) setRules(Object.fromEntries(found.flat()));});
    return ()=>controller.abort();
  },[wanted]);
  return segments.map(s=>{
    const rule = limits(s) ? rules[query(s)] : undefined;
    return rule ? {...s,rule} : s;
  });
}
