import type { Flight } from "./flight";

export const koreanAirCarryOn = "https://www.koreanair.com/contents/plan-your-travel/baggage/carry-on-baggage?hl=de";
export const koreanAirChecked = "https://www.koreanair.com/contents/plan-your-travel/baggage/checked-baggage/free-baggage";

const fares = [
  { id: "saver", label: "일반석 · 세이버" },
  { id: "economy", label: "일반석 · 세이버 제외" },
  { id: "premium", label: "프리미엄석" },
  { id: "prestige", label: "프레스티지석" },
  { id: "first", label: "일등석" },
] as const;
export type KoreanAirFare = (typeof fares)[number]["id"];

// Korean Air lists these carry-on exceptions for departures from 2026-12-17.
const carryOnExceptions: Record<string, readonly string[]> = {
  ICN: ["LHR", "LGW", "IST", "SYD", "GUM", "HKT", "PNH", "KTI", "DYG", "XIY", "SZX"],
  PUS: ["GUM", "DAD", "CEB", "TAO", "NGO"],
  CJU: ["CJJ", "PUS", "KWJ", "HIN", "USN", "RSU"],
};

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
  return [{ id: "economy", label: "일반석" }, fares[3]] as const;
}

export function isKoreanAirFlight(flight: Flight) {
  return Boolean(flight.airline && /^(Korean Air|대한항공)(?:\s|$)/i.test(flight.airline)) ||
    /^(KE|KAL)\d/.test(flight.number);
}

export function koreanAirAllowance(flight: Flight, fare: KoreanAirFare) {
  const group = routeGroup(flight);
  const upperCabin = fare === "prestige" || fare === "first";
  const { departure, arrival, departureDate } = flight;
  const exception = departureDate >= "2026-12-17" && (
    carryOnExceptions[departure.code]?.includes(arrival.code) ||
    carryOnExceptions[arrival.code]?.includes(departure.code)
  );

  const carryOn = {
    count: upperCabin ? 2 : 1,
    kg: upperCabin ? (exception ? 20 : 18) : 10,
    personalItem: !upperCabin || Boolean(exception),
  };
  const total = upperCabin ? 30 : 20;
  const pieces = upperCabin ? (fare === "first" ? 3 : 2)
    : fare !== "saver" && (group === "americas" || group === "brazil") ? 2 : 1;
  const perBag = upperCabin ? 32 : 23;
  const checked = group === "domestic" ? {
    total, pieces: Infinity, perBag: Infinity, allowance: `총 ${total} kg 이내`,
  } : group === "unknown" ? null : {
    total: Infinity, pieces, perBag, allowance: `${pieces}개 · 개당 ${perBag} kg 이내`,
  };
  const brazilEconomy = group === "brazil" && (fare === "economy" || fare === "saver");

  return {
    carryOn, checked,
    checkedLabel: group === "domestic" ? "국내선" : group === "brazil" ? "브라질 출도착" :
      group === "americas" ? "미주 출도착" : "국제선",
    brazilEconomy,
  };
}
