import type { Flight } from "./flight";
import { departureInstant } from "./check-in-time";

import { airborne, cancelled, effectiveAt, uncertainCancel } from "./flight-updates";

type Journey = {legs: {flight:Flight}[]; demo:boolean};

export function nextDeparture<T extends Journey>(journeys:T[], now:number) {
  let next: {journey:T;flight:Flight;at:number} | undefined;
  let uncertain = false;
  for (const journey of journeys) {
    for (const {flight} of journey.legs) {
      if (cancelled(flight)||airborne(flight)) continue;
      const at = effectiveAt(flight.departure);
      if (!Number.isFinite(at)) {
        uncertain = true;
        continue;
      }
      const pending=/^delayed$/i.test(flight.status??"") || uncertainCancel(flight);
      if (at <= now && (!pending || now-at>86400000)) continue;
      // Keep the booked order if a delay overlaps a connection.
      const order=(f:Flight,time:number)=>Math.min(departureInstant(f.departure)||time,time);
      if (next && order(flight,at)>=order(next.flight,next.at)) continue;
      next = {journey,flight,at};
    }
  }
  return {next, uncertain};
}

export function checkInState(at:number, now:number, opens:number|null, closes:number|null) {
  if (closes !== null && now >= at - closes*60000) return "마감 시각 지남";
  if (opens === null) return "항공사 확인";
  if (now < at - opens*60000) return "시작 전";
  return closes === null ? "시작 시각 지남 · 마감 확인" : "체크인 가능 시간";
}

export function timeLeft(ms:number) {
  const minutes = Math.ceil(ms/60000);
  const days = Math.floor(minutes/1440);
  const hours = Math.floor(minutes/60)%24;
  if (days) return days+"일 "+hours+"시간";
  return (hours ? hours+"시간 " : "")+minutes%60+"분";
}
