import type { Airport, Flight } from "./flight";
import { departureInstant } from "./check-in-time";
import { airborne, cancelled, effectiveAt } from "./flight-updates";

export type DayState = "past"|"departed"|"today"|"next"|"";
export const dayLabels:Record<DayState,string> = {
  past:"지난 일정", departed:"출발 시각 지남", today:"오늘 탑승", next:"다음 항공편", "":"",
};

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

// Marks only a trip in progress. Before the first day and after the last flight every row stays plain.
export function tripDays(flights:Flight[], now:number, next?:Flight):DayState[] {
  const states = flights.map(f => now ? stateOf(f,now,f===next) : "");
  const onDay = states.some(s => s==="today" || s==="departed");
  if (!onDay && !(states.includes("past") && next && flights.includes(next))) return flights.map(() => "");
  return states.map((s,i) => s || (!onDay && flights[i]===next ? "next" : ""));
}

// The row to bring into view: the flight to board first, then one in the air, then the next one.
export function focusRow(states:DayState[]) {
  for (const state of ["today","departed","next"] as const) if (states.includes(state)) return states.indexOf(state);
  return -1;
}
