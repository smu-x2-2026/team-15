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
