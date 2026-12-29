import type { Flight } from "./flight";
import { aeroK, airFrance, airPremia, asiana, easyJet, eastar, jejuAir, jinAir, koreanAir, lot, peach, ryanair, singapore, tap, trinity, vietjet, vietnam } from "./airline-rules";

// Display only. Saved trips, shared links and rule matching keep the name they were given.
const names:[RegExp,string][] = [
  [/^Korean Air\b/i,koreanAir.name],[/^Jeju\s*Air\b/i,jejuAir.name],[/^Jin\s*Air\b/i,jinAir.name],
  [/^(T.?way|Trinity Airways|TW$|티웨이|트리니티)/i,trinity.name],[/^Eastar/i,eastar.name],[/^Aero\s?K\b/i,aeroK.name],
  [/^Air Premia\b/i,airPremia.name],[/^Asiana/i,asiana.name],[/^Air France\b/i,airFrance.name],[/^easyJet/i,easyJet.name],
  [/^Ryanair/i,ryanair.name],[/^TAP\b/i,tap.name],[/^LOT\b/i,lot.name],[/^VietJet/i,vietjet.name],
  [/^Vietnam Airlines/i,vietnam.name],[/^Singapore Airlines/i,singapore.name],[/^Peach/i,peach.name],
  [/^British Airways/i,"영국항공"],
];
export function airlineLabel({airline}:Pick<Flight,"airline">) {
  const name = airline?.trim();
  return name ? names.find(([pattern])=>pattern.test(name))?.[1] ?? name : null;
}
