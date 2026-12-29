import type { Airport, Flight } from "./flight";
import { departureInstant } from "./check-in-time";
import { airborne, cancelled, effectiveAt, revisedClock } from "./flight-updates";

export type DayState = "past"|"departed"|"today"|"next"|"";

// Calendar day at the airport itself, read from the gap between its local and exact scheduled times.
function localDay(airport:Airport, time:number) {
  const wall = Date.parse(airport.scheduledLocal?.trim().slice(0,16).replace(" ","T")+"Z");
  const shifted = new Date(time + wall - departureInstant(airport));
  return Number.isFinite(shifted.getTime()) ? shifted.toISOString().slice(0,10) : null;
}

function stateOf(f:Flight, now:number, upcoming:boolean):DayState {
  if (cancelled(f)) return "";
  if (/^(arrived|landed)$/i.test(f.status??"")) return "past";
  const at = effectiveAt(f.departure);
  if (!Number.isFinite(at)) return "";
  const today = localDay(f.departure,now);
  if (airborne(f) || (at<=now && !upcoming)) {
    const end = effectiveAt(f.arrival);
    return (Number.isFinite(end) ? end<=now : today!==f.departureDate) ? "past" : "departed";
  }
  if (at<=now) return "today"; // Delayed without a new time: still waiting to board.
  return today && (today===f.departureDate || today===localDay(f.departure,at)) ? "today" : "";
}

// How much of a flight has passed, 0 to 1. Unknown when either time is missing.
export function flown(f:Flight, now:number) {
  const start = effectiveAt(f.departure), end = effectiveAt(f.arrival);
  return end>start ? Math.min(1,Math.max(0,(now-start)/(end-start))) : null;
}

export type Progress = {phase:"before"|"during"|"after"|"check"; day:number; total:number; at:number; today:string};

// Where a trip stands now. day counts calendar days where the traveler is; at is the real time passed, 0 to 1.
export function tripProgress(flights:Flight[], now:number, next?:Flight):Progress|null {
  const first = flights[0], last = flights.at(-1);
  if (!now || !first || !last || first===last) return null;
  const start = effectiveAt(first.departure), landing = effectiveAt(last.arrival);
  const known = Number.isFinite(landing);
  const end = known ? landing : effectiveAt(last.departure);
  // From takeoff on, use the clock of the place the traveler is going to. Flying west never turns the day back.
  const left = flights.filter(f => !cancelled(f) && effectiveAt(f.departure)<=now).at(-1);
  const there = left && localDay(left.arrival,now);
  const today = there ? there>left.departureDate ? there : left.departureDate : localDay((left ?? first).departure,now);
  if (!today || !(end>start)) return null; // Missing times are not guessed.
  const count = (day:string) => Math.round((Date.parse(day)-Date.parse(first.departureDate))/86400000)+1;
  const lastDay = last.arrival.scheduledLocal?.trim().slice(0,10) || last.departureDate;
  const total = Math.max(1,count(lastDay)), day = Math.min(total,Math.max(0,count(today)));
  const over = (known ? end<=now : today>lastDay) && !(next && flights.includes(next));
  const phase = over ? cancelled(last) ? "check" : "after" : day<1 && now<start ? "before" : "during";
  return {phase, day, total, today, at: over ? 1 : Math.min(1,Math.max(0,(now-start)/(end-start)))};
}

// True when the next flight leaves from another airport within a day, so the traveler has to move between them.
export function airportChange(prev:Flight, next:Flight) {
  if (prev.arrival.code===next.departure.code) return false;
  const gap = effectiveAt(next.departure) - effectiveAt(prev.arrival);
  if (Number.isFinite(gap)) return gap < 86400000;
  // Without exact times compare the calendar days instead.
  const landed = prev.arrival.scheduledLocal?.trim().slice(0,10) || prev.departureDate;
  return Date.parse(next.departureDate) - Date.parse(landed) <= 86400000;
}

// Marks only a trip in progress. Before the first day and after the last flight every row stays plain.
export function tripDays(flights:Flight[], now:number, next?:Flight):DayState[] {
  const states = flights.map(f => now ? stateOf(f,now,f===next) : "");
  const onDay = states.some(s => s==="today" || s==="departed");
  if (!onDay && !(states.includes("past") && next && flights.includes(next))) return flights.map(() => "");
  return states.map((s,i) => s || (!onDay && flights[i]===next ? "next" : ""));
}

// The only highlighted row: the first flight still to board today, then one in the air, then the next one.
export function focusRow(states:DayState[]) {
  for (const state of ["today","departed","next"] as const) if (states.includes(state)) return states.indexOf(state);
  return -1;
}

export function dayLabel(state:DayState, main:boolean, f:Flight, now:number) {
  if (state==="past") return "지난 일정";
  if (state==="departed") return "출발 시각 지남";
  if (state==="next") return "다음 항공편";
  if (state!=="today") return "";
  if (!main) return "오늘 일정";
  // Show the time only when it is still ahead today; a delay can have no new time or pass midnight.
  const clock = revisedClock(f.departure) ?? f.departure.scheduledLocal?.trim().slice(0,16).replace("T"," ");
  return clock && effectiveAt(f.departure)>now && clock.slice(0,10)===localDay(f.departure,now) ? `오늘 ${clock.slice(11)} 출발` : "오늘 탑승";
}
