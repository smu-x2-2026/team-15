import type { Airport, Flight, FlightResponse } from "../../../lib/flight";

const host = "aerodatabox.p.rapidapi.com";
// The provider labels these flight numbers with another airline's name.
const airlineNames: Record<string, string> = { YP: "Air Premia" };
// Future dates can take the provider more than ten seconds.
export const maxDuration = 30;

type Movement = {
  airport?: { iata?: string; icao?: string; name?: string; location?: { lat?: number; lon?: number } };
  revisedTime?: { local?: string; utc?: string };
  scheduledTime?: { local?: string; utc?: string };
};

type ProviderFlight = {
  number?: string;
  airline?: { name?: string };
  codeshareStatus?: string;
  status?: string;
  departure?: Movement;
  arrival?: Movement;
};

function reply(body: FlightResponse, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function readDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function readAirport(movement?: Movement): Airport | null {
  const airport = movement?.airport;
  const code = airport?.iata || airport?.icao;
  if (!code) return null;

  const { lat, lon } = airport?.location ?? {};
  return {
    code,
    name: airport?.name || code,
    icao: airport?.icao ?? null,
    scheduledLocal: movement?.scheduledTime?.local ?? null,
    scheduledUtc: movement?.scheduledTime?.utc ?? null,
    revisedLocal: movement?.revisedTime?.local ?? null,
    revisedUtc: movement?.revisedTime?.utc ?? null,
    location: typeof lat === "number" && typeof lon === "number" &&
      Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null,
  };
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const number = (params.get("number") ?? "").toUpperCase().replace(/\s+/g, "");
  const day = params.get("date") ?? "";
  if (!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$|^[A-Z]{3}\d{1,4}[A-Z]?$/.test(number) ||
      /^\d+$/.test(number) || !readDate(day)) {
    return reply({ error: "항공편명(예: KE901)과 올바른 출발일을 입력하세요." }, 400);
  }

  const key = process.env.AERODATABOX_API_KEY?.trim();
  if (!key) return reply({ error: "아직 항공편 API 키가 설정되지 않았어요." }, 503);

  const url = new URL(`https://${host}/flights/number/${number}/${day}`);
  url.search = new URLSearchParams({ dateLocalRole: "Departure", withLocation: "true" }).toString();

  try {
    const response = await fetch(url, {
      headers: { "x-rapidapi-key": key, "x-rapidapi-host": host, Accept: "application/json" },
      signal: AbortSignal.timeout(25000),
      cache: "no-store",
      redirect: "error",
    });
    if (response.status === 204 || response.status === 404) {
      return reply({ error: "해당 출발일에 이 항공편을 찾지 못했어요." }, 404);
    }
    if (response.status === 429) {
      return reply({ error: "항공편 조회 한도에 도달했어요. 잠시 후 다시 시도하세요." }, 429);
    }
    if (response.status === 400) {
      return reply({ error: "이 편명이나 날짜로는 조회할 수 없어요. 예약 확인서와 비교하거나 직접 입력하세요." }, 400);
    }
    if (response.status === 401 || response.status === 403) {
      return reply({ error: "항공편 API 접근이 거부됐어요. 서버의 키와 API 구독을 확인하세요." }, 503);
    }
    if (!response.ok) throw new Error("Provider response failed");

    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) throw new Error("Provider response has an unexpected format");
    const flights = new Map<string, Flight>();
    for (const row of rows as ProviderFlight[]) {
      const rawNumber = row?.number?.replace(/\s+/g, "").toUpperCase();
      // The provider can return marketing codeshares alongside the operating record.
      if (rawNumber && rawNumber !== number && /^[A-Z0-9]{2}\d/.test(number)) continue;
      const departure = readAirport(row?.departure);
      const arrival = readAirport(row?.arrival);
      if (!departure || !arrival || (departure.scheduledLocal && !departure.scheduledLocal.startsWith(day))) continue;

      const codeshare = row.codeshareStatus === "IsOperator" ? false :
        row.codeshareStatus === "IsCodeshared" ? true : null;
      const recordKey = [departure.code, arrival.code, departure.scheduledLocal].join("/");
      const existing = flights.get(recordKey);
      if (existing && (existing.codeshare === false || codeshare !== false)) continue;
      flights.set(recordKey, {
        number: rawNumber ?? number, airline: airlineNames[(rawNumber ?? number).slice(0, 2)] ?? row.airline?.name ?? null, status: row.status ?? null,
        codeshare, departure, arrival, departureDate: day, checkedAt: new Date().toISOString(),
      });
    }

    if (!flights.size) return reply({ error: "해당 출발일에 조회할 수 있는 항공편 정보가 없어요." }, 404);
    if (flights.size > 1) return reply({ error: "같은 항공편명과 출발일에 여러 구간이 조회돼 한 편을 특정할 수 없어요." }, 409);
    const [flight] = flights.values();
    return reply({ flight });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return reply({ error: "항공편 정보 제공처의 응답이 늦어요. 다시 조회하거나 직접 입력하세요." }, 504);
    }
    return reply({ error: "항공편 정보를 가져오지 못했어요. 잠시 후 다시 시도하세요." }, 502);
  }
}

