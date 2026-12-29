import { airlineLabel } from "../lib/airline-name";
import { disruption } from "../lib/flight-updates";
import type { Airport, Flight } from "../lib/flight";
import { isKoreanAirFlight } from "../lib/korean-air-baggage";
import { isKoreanAirport, localTimeBeforeDeparture, minutesBeforeDeparture } from "../lib/check-in-time";
import { isAirFranceLisbon, isJejuAirDomestic } from "../lib/baggage-rules";
import { lowCostCheckIn, type CheckInRule } from "../lib/check-in-rules";

const koreanOnline = "https://www.koreanair.com/contents/plan-your-travel/check-in/self-check-in/online-check-in";
const koreanCounter = "https://www.koreanair.com/contents/plan-your-travel/check-in/counter-check-in/airport-counter";
const jejuGuide = "https://www.jejuair.net/ko/linkService/fastProcedure/guide.do?index=2";
const airFranceOnline = "https://wwws.airfrance.fr/en/check-in";
const parisCounter = "https://wwws.airfrance.fr/fr-fr/vols-de-paris";

export function checkInRule(flight: Flight): CheckInRule | null {
  if (flight.codeshare === true) return null;
  const route = flight.departure.code+"-"+flight.arrival.code;
  const number = flight.number.replace(/\s/g,"").toUpperCase();
  const note = "마감 시각과 탑승권 발급 조건은 항공사 예약 내역에서 확인하세요.";
  if (/^(U2|EZY|EJU|EZS)\d/.test(number)) return {
    opens:30*24*60, closesOnline:120, closesCounter:null, note,
    links:[{href:"https://www.easyjet.com/en/help/booking-and-check-in/check-in",label:"이지젯 체크인 안내"}],
  };
  if (/^(FR|RYR)\d/.test(number)) return {
    opens:72*60, reservedSeatOpens:60*24*60, closesOnline:120, closesCounter:null,
    note:"왕복 좌석을 미리 지정했다면 두 항공편 모두 출발까지 60일 이내여야 해요. 온라인 체크인을 놓치면 공항에서 수수료가 부과될 수 있어요.",
    links:[{href:"https://help.ryanair.com/hc/en-gb/articles/12888949622417-When-can-I-check-in",label:"라이언에어 체크인 안내"}],
  };
  if (/^(BA|BAW)\d/.test(number) && route==="PRG-LHR") return {
    opens:1440, closesOnline:null, closesCounter:null, note,
    links:[{href:"https://www.britishairways.com/content/en/us/information/checking-in-and-boarding/checking-in.html",label:"영국항공 체크인 안내"}],
  };
  if (/^(TP|TAP)\d/.test(number) && ["LHR-LIS","LIS-MAD","LHR-OPO","LIS-BCN","LGW-OPO"].includes(route)) return {
    opens:2160, closesOnline:null, closesCounter:45,
    note:"공항 수속과 수하물 위탁은 출발 45분 전에 마감돼요. 온라인 마감은 예약 내역에서 확인하세요.",
    links:[{href:"https://www.flytap.com/en-gb/check-in-information",label:"TAP 체크인 안내"}],
  };
  if (/^(LO|LOT)\d/.test(number) && ["MAD-WAW","BCN-WAW","WAW-ICN"].includes(route)) return {
    opens:2160, closesOnline:120, closesCounter:null, note,
    links:[{href:"https://www.lot.com/pl/en/journey/information-checkin/web-check-in",label:"LOT 체크인 안내"}],
  };
  if (isJejuAirDomestic(flight)) return {
    opens: 24 * 60, closesOnline: 30, closesCounter: 30,
    note: "모바일 탑승권을 발급받지 못하면 공항 키오스크 또는 카운터에서 발급받으세요.",
    links: [{ href: jejuGuide, label: "제주항공 국내선 탑승 수속" }],
  };
  if (isAirFranceLisbon(flight) || (/^(AF|AFR)\d/.test(number) && ["CDG-LIS","LIS-CDG"].includes(route))) {
    const fromParis = flight.departure.code === "CDG";
    return {
      opens: 30 * 60, closesOnline: null, closesCounter: fromParis ? 40 : null, typicalCounter: fromParis,
      note: fromParis ? "공항 마감은 파리발 유럽 노선의 일반 기준이에요. 항공권에 표시된 마감 시각을 확인하세요." :
        "리스본 출발편의 공항 수속 마감은 예약 내역에서 확인하세요.",
      links: [
        { href: airFranceOnline, label: "에어프랑스 체크인" },
        ...(fromParis ? [{ href: parisCounter, label: "파리 출발 공항 수속" }] : []),
      ],
    };
  }
  if (!isKoreanAirFlight(flight)) return lowCostCheckIn(flight);

  const airports = [flight.departure, flight.arrival];
  const domestic = airports.every(isKoreanAirport);
  const knownRoute = domestic || airports.every((airport) => airport.icao || isKoreanAirport(airport));
  const northAmerica = airports.some(({ icao }) => icao && /^(K|C|PA|PF|PH)/.test(icao));
  const closes = knownRoute ? (domestic ? 30 : 60) : null;
  return {
    opens: knownRoute ? (northAmerica ? 24 : 48) * 60 : null,
    closesOnline: closes,
    closesCounter: closes,
    note: "탑승권이 발급되지 않거나 여권·비자 확인이 필요하면 공항 카운터를 이용하세요.",
    links: [{ href: koreanOnline, label: "대한항공 온라인 체크인" }, { href: koreanCounter, label: "대한항공 공항 카운터" }],
  };
}

function Deadline({ label, airport, minutes, typical }: {
  label: string; airport: Airport; minutes: number | null; typical?: boolean;
}) {
  const local = minutes === null ? null : localTimeBeforeDeparture(airport, minutes);
  const relative = minutes === null ? null : minutesBeforeDeparture(minutes);
  return <div className="min-w-0 rounded-xl bg-soft p-3">
    <dt className="text-sm text-sub">{label}</dt>
    <dd className="mt-1 font-bold tabular-nums">{local ?? relative ?? "항공사 예약 내역 확인"}</dd>
    {relative && (local || typical) && <dd className="mt-1 text-xs text-sub">
      {local ? relative : ""}{local && typical ? " · " : ""}{typical ? "일반 기준" : ""}
    </dd>}
  </div>;
}

export function CheckInPanel({ segments, className, offset = 0 }: {
  segments: { id: string; flight: Flight }[]; className: string; offset?:number;
}) {
  return (
    <section className={className} aria-labelledby="check-in-heading">
      <h2 id="check-in-heading" className="text-lg font-bold">체크인 안내</h2>
      <p className="mt-2 text-sm leading-relaxed text-sub">탑승하려면 체크인 후 탑승권을 받아야 해요. 표시 시각은 조회한 예정 출발 시각과 출발 공항 현지 시간 기준이에요.</p>
      <div className="mt-4 grid gap-4">
        {segments.map(({ id, flight }, index) => {
          const cancelled = /^(Canceled|Cancelled)$/i.test(flight.status ?? "");
          const rule = cancelled ? null : checkInRule(flight);

          return <article key={id} className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h3 className="font-bold">구간 {offset + index + 1} · {airlineLabel(flight) || "항공사 정보 미제공"} · {flight.number} · {flight.departure.code} → {flight.arrival.code}</h3>
              {rule && rule.closesCounter!==null && <span className="rounded-md bg-warm px-2 py-1 text-xs font-bold text-warn">온라인 사전 체크인 선택</span>}
            </div>
            {rule ? <>
              <dl className="mt-3 grid gap-2 sm:grid-cols-3">
                {rule.reservedSeatOpens && <Deadline label="좌석 사전 지정 시 시작" airport={flight.departure} minutes={rule.reservedSeatOpens} />}
                <Deadline label={rule.reservedSeatOpens ? "무작위 배정 시 시작" : "온라인 체크인 시작"} airport={flight.departure} minutes={rule.opens} />
                <Deadline label="온라인 체크인 마감" airport={flight.departure} minutes={rule.closesOnline} />
                {!rule.reservedSeatOpens && <Deadline label="공항 수속 마감" airport={flight.departure} minutes={rule.closesCounter} typical={rule.typicalCounter} />}
              </dl>
              {disruption(flight) && <p className="mt-3 text-sm font-medium text-warn">체크인은 원래 예정 시각 기준이에요. 항공사에서 마감 시각을 다시 확인하세요.</p>}
              <p className="mt-3 text-sm leading-relaxed text-sub">{rule.closesCounter!==null && "공항에서도 체크인할 수 있어요. "}{rule.note}
                {flight.codeshare === null && " 표시된 항공사가 직접 운항하는 경우의 안내예요."}
                {rule.opens !== null && !localTimeBeforeDeparture(flight.departure, rule.opens) && " 현지 시각을 계산할 수 없는 경우 출발 몇 시간 전인지로 표시해요."}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                {rule.links.map(({ href, label }) => <a key={href} className="underline underline-offset-4" href={href} target="_blank" rel="noreferrer">{label}</a>)}
              </div>
            </> : <p className="mt-2 text-sm leading-relaxed text-sub">
              {cancelled ? "결항으로 표시된 항공편이에요. 항공사 예약 내역에서 변경된 여정을 확인하세요." :
                flight.codeshare === true ? "공동운항편이에요. 예약 확인서에 표시된 실제 운항 항공사에서 사전 체크인 필요 여부와 공항 마감 시각을 확인하세요." :
                "이 구간은 예약 내역이나 운항 항공사에서 사전 체크인 필요 여부와 공항 마감 시각을 확인하세요."}
            </p>}
          </article>;
        })}
      </div>
    </section>
  );
}
