import type { Airport, Flight } from "./flight";
import { carrier, korean, policy } from "./extra-airlines";
import { isJejuAirDomestic } from "./baggage-rules";

export type CheckInRule = {
  opens: number | null;
  reservedSeatOpens?: number;
  closesOnline: number | null;
  closesCounter: number | null;
  typicalCounter?: boolean;
  note: string;
  links: { href: string; label: string }[];
};

// Minutes before departure, read on the airlines' own pages on 2026-12-28.
// Jin Air domestic times were checked separately on 2026-12-29.
const pages = {
  LJ: [["https://www.jinair.com/ready/checkin", "진에어 웹·모바일 체크인 안내"]],
  "7C": [["https://www.jejuair.net/ko/linkService/fastProcedure/guide.do", "제주항공 국제선 탑승 수속"]],
  TW: [["https://www.trinityairways.com/app/serviceInfo/contents/1121", "트리니티항공 온라인 체크인 안내"],
    ["https://www.trinityairways.com/app/customerCenter/faq?priCategoryId=F0400", "트리니티항공 공항 수속 질문"]],
  ZE: [["https://main.eastarjet.com/service-guide/online-check-in", "이스타항공 온라인 체크인 안내"]],
  RF: [["https://www.aerok.com/ko-KR/boarding/check-in-guide", "에어로케이 체크인 안내"],
    ["https://www.aerok.com/ko-KR/boarding/check-in-procedures/domestic-flights", "에어로케이 탑승 수속 안내"]],
  YP: [["https://www.airpremia.com/a/ko/checkin/online/webview/guide", "에어프레미아 온라인 체크인 안내"],
    ["https://www.airpremia.com/a/ko/support/checkin/info", "에어프레미아 탑승 수속 안내"]],
  // The three below were read on 2026-12-29. Peach did not show its check-in page.
  VJ: [["https://www.vietjetair.com/en/pages/to-have-a-good-flight-1791358224234/how-to-check-in-1685510691899", "비엣젯항공 체크인 안내"]],
  VN: [["https://www.vietnamairlines.com/us/en/travel-information/check-in/online-check-in", "베트남항공 온라인 체크인 안내"]],
  SQ: [["https://www.singaporeair.com/en_UK/gr/travel-info/check-in/", "싱가포르항공 체크인 안내"]],
};

const listed = (airport: Airport, codes: string) => codes.split(" ").includes(airport.code);
const inRegion = (airport: Airport, icao: RegExp, codes: string) => icao.test(airport.icao ?? "") || listed(airport, codes);
const china = (a: Airport) => inRegion(a, /^Z[^KM]/, "PEK PKX PVG SHA CAN SZX TAO YNJ DLC SHE XIY HRB CGO CSX WEH YNT");
const vietnam = (a: Airport) => inRegion(a, /^VV/, "SGN HAN DAD CXR PQC DLI");

export function lowCostCheckIn(flight: Flight): CheckInRule | null {
  const code = carrier(flight);
  if (code !== "7C" && code !== "TW" && code !== "ZE" && code !== "RF" && code !== "YP" && code !== "LJ" && code !== "VJ" && code !== "VN" && code !== "SQ") return null;
  if (isJejuAirDomestic(flight)) return null;
  const { departure, arrival } = flight;
  const fromKorea = korean(departure);
  const domestic = fromKorea && korean(arrival);
  const links = pages[code].map(([href, label]) => ({ href, label }));
  const open = (closesOnline: number, closesCounter: number, note: string): CheckInRule =>
    ({ opens: 24 * 60, closesOnline, closesCounter, note, links });
  const airportOnly = (closesCounter: number, note: string): CheckInRule =>
    ({ opens: null, closesOnline: null, closesCounter, note, links });
  const counter = "유아 동반이나 직원 확인이 필요한 승객은 공항 카운터를 이용하세요.";

  if (code === "LJ") return domestic ? open(30, 30, "출발 30분 전까지 출발장에 입장하세요. " + counter) : null;
  if (code === "VJ" || code === "VN" || code === "SQ") {
    // Times were read for the same routes as the baggage rules.
    if (!policy(flight)?.choices.length) return null;
    if (code === "VN") return open(60, 50, counter);
    if (code === "SQ") return { opens: 48 * 60, closesOnline: 90, closesCounter: null, links,
      note: "공항 카운터 마감은 예약 내역에서 확인하세요." };
    return airportOnly(60, "맡길 짐이 있으면 온라인 체크인이 안 돼요. " + (departure.code === "SGN"
      ? "호찌민 출발 국제선은 온라인 체크인 후 탑승권을 A4 종이로 뽑아 가야 해요."
      : "온라인 체크인 시간은 예약 내역에서 확인하세요."));
  }
  if (code === "7C") {
    if (domestic) return open(30, 30, counter);
    const covered = listed(departure, "ICN GMP PUS HKD NRT FSZ NGO KIX MYJ HIJ OIT FUK OKA UKB");
    if (!covered || [departure, arrival].some(a => a.code === "SPN" || china(a)))
      return airportOnly(60, "이 노선은 모바일 체크인이 제한될 수 있어요. 가능한지 항공사에서 확인하세요.");
    return open(90, 60, counter);
  }
  if (code === "TW") {
    if (domestic) return open(35, 30, "만 19세 미만은 교환증이 발급될 수 있어요. " + counter);
    const abroad = inRegion(departure, /^[LE]/, "CDG FCO BCN ZAG FRA FUK KIX NRT CTS OKA KMJ HSG UKB NGO TSA HKG SYD BKK CGK");
    if (!fromKorea && !abroad) return airportOnly(50, "이 공항에서 출발하는 편은 온라인 체크인이 안 돼요.");
    return open(60, 50, "국제선은 일부 노선만 온라인 체크인이 가능해요. " + counter);
  }
  if (code === "ZE") {
    if (domestic) return open(35, 30, "공항 마감은 수하물 위탁 마감 기준이에요. " + counter);
    if (china(departure) || vietnam(departure) || departure.code === "ALA")
      return airportOnly(60, "베트남·알마티·중국 출발편은 온라인 체크인이 안 돼요. 공항 마감은 수하물 위탁 마감 기준이에요.");
    return open(90, 60, "공항 마감은 수하물 위탁 마감 기준이에요. " + counter);
  }
  if (code === "RF") {
    if (domestic) return open(35, 20, counter);
    if (!fromKorea) return airportOnly(60, "해외 출발편은 온라인 체크인이 안 돼요.");
    return open(180, 60, counter);
  }
  const other = fromKorea ? arrival : departure;
  const covered = inRegion(other, /^(K|PA|PH|RJ|RO|VH|VT|VV)/, "LAX SFO EWR JFK SEA HNL IAD NRT HND KIX FUK OKA CTS NGO HKG BKK DMK CNX HKT") || vietnam(other);
  if (!covered) return airportOnly(60, "온라인 체크인은 미주·일본·홍콩·태국·베트남 노선만 안내돼 있어요. 공항별 마감이 다를 수 있어요.");
  return { opens: null, closesOnline: 90, closesCounter: 60, links,
    note: "온라인 체크인은 예매 직후부터 신청할 수 있고 탑승권은 출발 24시간 전에 발급돼요. 공항별 마감이 다를 수 있어요." };
}
