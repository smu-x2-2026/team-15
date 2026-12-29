import type { Airport } from "./flight";

const timeZones: Record<string, string> = {
  PRG: "Europe/Prague",
  LHR: "Europe/London",
  LGW: "Europe/London",
  STN: "Europe/London",
  MAD: "Europe/Madrid",
  BCN: "Europe/Madrid",
  OPO: "Europe/Lisbon",
  WAW: "Europe/Warsaw",
  CDG: "Europe/Paris",
  LIS: "Europe/Lisbon",
  JFK: "America/New_York",
  LAX: "America/Los_Angeles",
  SFO: "America/Los_Angeles",
  SEA: "America/Los_Angeles",
  YVR: "America/Vancouver",
  YYZ: "America/Toronto",
  NRT: "Asia/Tokyo",
  HND: "Asia/Tokyo",
  KIX: "Asia/Tokyo",
  NGO: "Asia/Tokyo",
  FUK: "Asia/Tokyo",
  OKA: "Asia/Tokyo",
  CTS: "Asia/Tokyo",
  SGN: "Asia/Ho_Chi_Minh",
  HAN: "Asia/Ho_Chi_Minh",
  DAD: "Asia/Ho_Chi_Minh",
  CXR: "Asia/Ho_Chi_Minh",
  PQC: "Asia/Ho_Chi_Minh",
  SIN: "Asia/Singapore",
};

export function isKoreanAirport(airport: Airport) {
  return Boolean(airport.icao?.startsWith("RK")) || ["GMP", "CJU", "ICN", "PUS"].includes(airport.code);
}

export function departureInstant(airport: Airport) {
  // AeroDataBox timestamps may use a space between date and time.
  const local = airport.scheduledLocal?.trim().replace(" ", "T");
  const utc = airport.scheduledUtc?.trim().replace(" ", "T");
  if (utc) {
    const instant = Date.parse(/Z$|[+-]\d{2}:?\d{2}$/.test(utc) ? utc : utc + "Z");
    if (Number.isFinite(instant)) return instant;
  }
  if (!local) return NaN;
  if (/Z$|[+-]\d{2}:?\d{2}$/.test(local)) return Date.parse(local);
  return isKoreanAirport(airport) ? Date.parse(local + "+09:00") : NaN;
}

export function localTimeBeforeDeparture(airport: Airport, minutes: number) {
  const timeZone = isKoreanAirport(airport) ? "Asia/Seoul" : timeZones[airport.code];
  const departure = departureInstant(airport);
  if (!timeZone || !Number.isFinite(departure)) return null;

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(departure - minutes * 60_000);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}`;
}

export function minutesBeforeDeparture(minutes: number) {
  if (minutes % 60 === 0) return `출발 ${minutes / 60}시간 전`;
  if (minutes < 60) return `출발 ${minutes}분 전`;
  return `출발 ${Math.floor(minutes / 60)}시간 ${minutes % 60}분 전`;
}
