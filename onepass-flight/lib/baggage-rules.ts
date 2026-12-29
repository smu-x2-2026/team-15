import { policy } from "./extra-airlines";
import type { Flight } from "./flight";
import { airFrance, cabinSize, common, jejuAir } from "./airline-rules";
import { koreanAirAllowance, koreanAirFares, isKoreanAirFlight } from "./korean-air-baggage";

export const jejuAirFares = jejuAir.fares;
export function isJejuAirDomestic(flight: Flight) {
  const jejuAir = flight.airline
    ? /^(Jeju\s*Air|제주항공)(?:\s|$)/i.test(flight.airline)
    : /^(7C|JJA)\d/.test(flight.number);
  return jejuAir && [flight.departure, flight.arrival].every(({ icao, code }) =>
    icao ? icao.startsWith("RK") : code === "GMP" || code === "CJU");
}

export const airFranceFares = airFrance.fares;
export function isAirFranceLisbon(flight: Flight) {
  return /^Air France(?:\s|$)|^에어프랑스/i.test(flight.airline ?? "") &&
    [flight.departure.code, flight.arrival.code].sort().join("-") === "CDG-LIS";
}

// rule holds the answer from /api/baggage. Without it the bundled data is used.
export type Segment = { id: string; flight: Flight; fare: string; rule?: Limits };
export type Limits = {
  count: number; kg: number; personalItem: boolean; width: number; depth: number;
  pieces: number; total: number; perBag: number; brazil?: boolean; holdSize?: number|null; eachCabin?: number; unverifiedPersonal?: boolean; provisional?:boolean; personalCm?: number[];
  height?:number; personalKg?:number; separateWeights?:boolean;
  sumOnlyCm?:number; cabinSumCm?:number; personalSumCm?:number; personalGuidance?:string; includesPersonalWeight?:boolean;
};

export function options(f: Flight) {
  if (f.codeshare || /^(canceled|cancelled)$/i.test(f.status ?? "")) return [];
  const info = policy(f);
  if (info) return info.choices;
  if (isJejuAirDomestic(f)) return jejuAirFares;
  if (isAirFranceLisbon(f)) return airFranceFares;
  return isKoreanAirFlight(f) ? koreanAirFares(f) : [];
}

export function limits({ flight, fare, rule: answer }: Segment): Limits | null {
  if (answer) return answer;
  if (!options(flight).some(o => o.id === fare)) return null;
  const info = policy(flight);
  if (info) return info.rule(fare);
  if (isJejuAirDomestic(flight)) {
    const total = jejuAirFares.find(o => o.id === fare)!.checkedKg;
    return { ...jejuAir.carryOn, total, pieces:Infinity, perBag:Infinity };
  }
  if (isAirFranceLisbon(flight)) {
    const { cabinBag, checkedPieces } = airFranceFares.find(o => o.id === fare)!;
    return { ...airFrance.carryOn, ...(!cabinBag && {count:0, kg:Infinity}),
      pieces:checkedPieces, total:Infinity, perBag:airFrance.checkedPerBagKg };
  }
  const choice = koreanAirFares(flight).find(o => o.id === fare);
  if (!choice) return null;
  const rule = koreanAirAllowance(flight, choice.id);
  return rule.checked && { ...rule.carryOn, ...rule.checked, brazil:rule.brazilEconomy };
}

// Match the seat chosen before lookup to this route. null means the traveler must choose again.
export function seatFor(flight: Flight, seat: string): string | null {
  const known = {...flight,status:null};
  const list = options(known);
  if (seat === "other" || !list.length) return "";
  if (list.some(o => o.id === seat)) return seat;
  if (seat !== "cabin" || !list.some(o => o.id === "economy")) return null;
  const rule = (fare: string) => JSON.stringify(limits({id:"",flight:known,fare}));
  return !list.some(o => o.id === "saver") || rule("saver") === rule("economy") ? "economy" : null;
}

export function summarize(rules: Limits[]) {
  const min = (key: keyof Limits) => Math.min(...rules.map(r => Number(r[key])));
  const count = min("count"), kg = min("kg"), width = min("width"), depth = min("depth");
  const pieces = min("pieces"), total = min("total"), perBag = min("perBag");
  const noBag = !pieces || !total;
  const personal = rules.every(r => r.personalItem);
  const height = Math.min(...rules.map(r=>r.height ?? common.cabinHeightCm));
  const personalSize = common.personalItemCm.map((cm,i) => Math.min(...rules.map(r => (r.personalCm ?? common.personalItemCm)[i] ?? cm))).join(" × ") + " cm";
  const personalKg = Math.min(...rules.map(r=>r.personalKg ?? (r.separateWeights ? Infinity : r.kg)));
  const separate = rules.some(r=>r.separateWeights);
  const single = rules.length === 1 ? rules[0] : undefined;
  const cabin = count ? `기내 가방 ${count}개 · ${separate ? "가방" : "합계"} ${kg} kg 이내` :
    "개인 소지품 1개만" + (personalKg < Infinity ? ` · ${personalKg} kg 이내` : " · 무게 확인 필요");
  const cabinSum = single?.cabinSumCm ? ` · 세 변 합 ${single.cabinSumCm}cm 이내` : "";
  const personalSum = single?.personalSumCm ? ` · 세 변 합 ${single.personalSumCm}cm 이내` : "";
  const sumsOnly = rules.flatMap(r=>r.sumOnlyCm ? [r.sumOnlyCm] : []);
  const size = count ? sumsOnly.length===rules.length ? `가방당 세 변 합 ${Math.min(...sumsOnly)} cm 이내` : `가방당 ${height} × ${width} × ${depth} cm 이내` : "기내 캐리어 미포함";
  const personalWeight = count && separate && Number.isFinite(personalKg) ? ` · ${personalKg} kg 이내` : "";
  const personalCount = count && rules.every(r => r.separateWeights && r.personalKg == null)
    ? " 1개 추가 가능" : count ? " 1개" : "";
  const extra = rules.some(r => r.unverifiedPersonal) ? "개인 소지품 별도 허용 여부는 항공권 확인" : !count || personal ? `개인 소지품${personalCount} · ${personalSize} 이내${personalWeight}` : "개인 소지품도 가방 개수에 포함해 준비하세요.";
  const checked = noBag ? "무료 위탁 미포함" : [
    pieces < Infinity && `${pieces}개 · 개당 ${Math.min(perBag,total)} kg 이내`,
    total < Infinity && `총 ${total} kg 이내`,
  ].filter(Boolean).join(" · ");
  const reasons = rules.map(r => {
    const notes: string[] = [];
    if (!r.total || !r.pieces) notes.push("무료 위탁 미포함 · 짐을 부치려면 추가 구매");
    else if (!noBag) {
      if (r.total < Infinity && rules.some(o => o.total > r.total)) notes.push(`위탁 총 ${r.total} kg 제한`);
      if (r.pieces < Infinity && rules.some(o => o.pieces > r.pieces || o.perBag > r.perBag))
        notes.push(`위탁 ${r.pieces}개 · 개당 ${r.perBag} kg 제한`);
    }
    if (!r.count) notes.push("기내 캐리어 미포함");
    else if (count) {
      if (r.count === count && rules.some(o => o.count > count)) notes.push(`기내 가방 ${count}개 제한`);
      if (r.kg === kg && rules.some(o => o.kg > kg)) notes.push(`기내 합계 ${kg} kg 제한`);
      if (rules.some(o => o.width > r.width || o.depth > r.depth || (o.height??common.cabinHeightCm) > (r.height??common.cabinHeightCm))) notes.push(`기내 ${cabinSize(r)} 이내`);
      if (!r.unverifiedPersonal && !r.personalItem && rules.some(o => o.personalItem)) notes.push("개인 소지품 별도 허용 없음");
    }
    if (separate && r.personalKg===personalKg && rules.length>1) notes.push(`개인 소지품 ${personalKg} kg 제한`);
    if (r.provisional) notes.push("참고 기준 · 발권 내역 확인 필요");
    if (r.holdSize === null && !noBag) notes.push("위탁 크기는 항공사 확인 필요");
    if (r.brazil) notes.push("2025년 6월 30일 이후 발권 기준 · 이전 발권은 상세 규정 확인");
    return notes;
  });
  const cap = Math.min(...rules.map(r=>r.eachCabin ?? Infinity));
  const side = Math.min(...rules.map(r=>r.holdSize ?? common.checkedSumCm));
  const checkedSize = rules.some(r=>r.holdSize===null) ? "위탁 크기는 구간별 상세 규정 확인" : `가방당 세 변 합 ${side} cm 이내`;
  const cabinLabel = single?.includesPersonalWeight ? `기내 가방 ${count}개 + 추가 휴대품 · 합계 ${kg}kg 이내`
    : single?.personalGuidance ? `기내 가방 ${count}개 · ${kg}kg 이내`
    : single?.personalSumCm ? `기내 가방 ${count}개 + 개인 휴대품 1개 · 합계 ${kg}kg 이내`
    : cabin + (count>1 && isFinite(cap) ? ` · 개당 ${cap} kg` : "");
  return {cabin: cabinLabel, size:size+cabinSum, extra:single?.personalGuidance ?? extra+personalSum,checked,noBag,reasons,checkedSize};
}
