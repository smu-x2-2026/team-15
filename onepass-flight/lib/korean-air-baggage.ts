import type { Flight } from "./flight";
import { koreanAir } from "./airline-rules";

export const koreanAirCarryOn = koreanAir.sources.carryOn;
export const koreanAirChecked = koreanAir.sources.checked;

const fares = koreanAir.fares;
export type KoreanAirFare = string;
type Checked = { totalKg?: number; pieces?: number; perBagKg?: number };

const { exception: carryOnException, ...carryOnRules } = koreanAir.carryOn;
const exceptionRoutes: Record<string, string[]> = carryOnException.routes;

function routeGroup({ departure, arrival }: Flight) {
  const airports = [departure.icao, arrival.icao];
  if (airports.every((code) => code?.startsWith("RK"))) return "domestic";
  if (airports.some((code) => code && /^(SB|SD|SI|SJ|SN|SS|SW)/.test(code))) return "brazil";
  // ICAO regions for the Americas, plus Alaska and Hawaii.
  if (airports.some((code) => code && /^(C|K|M|S|T|PA|PH|PF|PO|PP|PW)/.test(code))) return "americas";
  return airports.every(Boolean) ? "international" : "unknown";
}

export function koreanAirFares(flight: Flight) {
  if (routeGroup(flight) !== "domestic") return fares;
  return fares.flatMap(({ id, domesticLabel }) => domesticLabel ? [{ id, label: domesticLabel }] : []);
}

export function isKoreanAirFlight(flight: Flight) {
  return Boolean(flight.airline && /^(Korean Air|대한항공)(?:\s|$)/i.test(flight.airline)) ||
    /^(KE|KAL)\d/.test(flight.number);
}

export function koreanAirAllowance(flight: Flight, fare: KoreanAirFare) {
  const group = routeGroup(flight);
  const upperCabin = fares.find(({ id }) => id === fare)?.cabin === "upper";
  const { departure, arrival, departureDate } = flight;
  const exception = departureDate >= carryOnException.from && (
    exceptionRoutes[departure.code]?.includes(arrival.code) ||
    exceptionRoutes[arrival.code]?.includes(departure.code)
  );

  const { width, depth } = carryOnRules;
  const carryOn = { width, depth, ...(!upperCabin ? carryOnRules.standard : exception ? carryOnException.upper : carryOnRules.upper) };
  const table: Record<string, unknown> = group === "domestic" ? koreanAir.checked.domestic
    : group === "international" ? koreanAir.checked.international : koreanAir.checked.americas;
  const rule = group === "unknown" ? undefined : table[fare] as Checked | undefined;
  const checked = !rule ? null : {
    total: rule.totalKg ?? Infinity, pieces: rule.pieces ?? Infinity, perBag: rule.perBagKg ?? Infinity,
    allowance: rule.totalKg ? `총 ${rule.totalKg} kg 이내` : `${rule.pieces}개 · 개당 ${rule.perBagKg} kg 이내`,
  };
  const brazilEconomy = group === "brazil" && (fare === "economy" || fare === "saver");

  return {
    carryOn, checked,
    checkedLabel: group === "domestic" ? "국내선" : group === "brazil" ? "브라질 출도착" :
      group === "americas" ? "미주 출도착" : "국제선",
    brazilEconomy,
  };
}
