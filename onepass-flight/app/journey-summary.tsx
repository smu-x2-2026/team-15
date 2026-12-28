import { policy } from "../lib/extra-airlines";
import { BaggageCard } from "./baggage-card";
import type { Flight } from "../lib/flight";
import { airFrance, common, jejuAir, personalItemSize } from "../lib/airline-rules";
import { koreanAirAllowance, koreanAirFares, isKoreanAirFlight } from "../lib/korean-air-baggage";
import { isAirFranceLisbon, airFranceFares } from "./air-france-baggage";
import { isJejuAirDomestic, jejuAirFares } from "./jeju-air-baggage";

type Segment = { id: string; flight: Flight; fare: string };
type Limits = {
  count: number; kg: number; personalItem: boolean; width: number; depth: number;
  pieces: number; total: number; perBag: number; brazil?: boolean; holdSize?: number|null; eachCabin?: number; unverifiedPersonal?: boolean; provisional?:boolean;
};

export function options(f: Flight) {
  if (f.codeshare || /^(canceled|cancelled)$/i.test(f.status ?? "")) return [];
  const info = policy(f);
  if (info) return info.choices;
  if (isJejuAirDomestic(f)) return jejuAirFares;
  if (isAirFranceLisbon(f)) return airFranceFares;
  return isKoreanAirFlight(f) ? koreanAirFares(f) : [];
}

export function limits({ flight, fare }: Segment): Limits | null {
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
  const cabin = count ? `기내 가방 ${count}개 · 합계 ${kg} kg 이내` : "개인 소지품 1개만" + (kg < Infinity ? ` · ${kg} kg 이내` : "");
  const size = count ? `가방당 ${common.cabinHeightCm} × ${width} × ${depth} cm 이내` : "기내 캐리어 미포함";
  const extra = rules.some(r => r.unverifiedPersonal) ? "개인 소지품 별도 허용 여부는 항공권 확인" : !count || personal ? `개인 소지품${count ? " 1개" : ""} · ${personalItemSize} 이내` : "개인 소지품도 가방 개수에 포함해 준비하세요.";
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
      if (rules.some(o => o.width > r.width || o.depth > r.depth)) notes.push(`기내 ${common.cabinHeightCm} × ${r.width} × ${r.depth} cm 이내`);
      if (!r.unverifiedPersonal && !r.personalItem && rules.some(o => o.personalItem)) notes.push("개인 소지품 별도 허용 없음");
    }
    if (r.provisional) notes.push("참고 기준 · 발권 내역 확인 필요");
    if (r.holdSize === null && !noBag) notes.push("위탁 크기는 항공사 확인 필요");
    if (r.brazil) notes.push("2025년 6월 30일 이후 발권 기준 · 이전 발권은 상세 규정 확인");
    return notes;
  });
  const cap = Math.min(...rules.map(r=>r.eachCabin ?? Infinity));
  const side = Math.min(...rules.map(r=>r.holdSize ?? common.checkedSumCm));
  const checkedSize = rules.some(r=>r.holdSize===null) ? "위탁 크기는 구간별 상세 규정 확인" : `가방당 세 변 합 ${side} cm 이내`;
  return {cabin: cabin + (count>1 && isFinite(cap) ? ` · 개당 ${cap} kg` : ""),size,extra,checked,noBag,reasons,checkedSize};
}

export function JourneySummary({segments,onSeat}: {
  segments: Segment[]; onSeat?: (id:string) => void;
}) {
  const rows = segments.map((s,i) => {
    const f = s.flight;
    const choices = options(f);
    const rule = limits(s);
    const issue = /^(canceled|cancelled)$/i.test(f.status ?? "") ? "결항 · 변경된 항공편을 확인하세요."
      : f.codeshare ? "공동운항 · 예약 확인서에서 실제 적용 규정을 확인하세요."
      : !choices.length ? "아직 지원하지 않는 구간이에요. 항공권에서 허용량을 확인하세요."
      : s.fare && !rule ? "공항 정보가 부족해 위탁 기준을 확인할 수 없어요." : "";
    return { ...s, rule, choices, issue, info:policy(f), label:`${i+1}구간 · ${f.departure.code} → ${f.arrival.code} · ${f.number}` };
  });
  const rules = rows.flatMap(row => row.rule ? [row.rule] : []);
  const summary = rules.length === rows.length ? summarize(rules) : null;
  const warnings = rows.map((row,i) => {
    const notes = [...(summary?.reasons[i] ?? [])];
    if (row.issue) notes.push(row.issue);
    else if (row.flight.codeshare === null) notes.push("표시된 항공사 직접 운항 기준으로 계산했어요. 실제 운항사를 확인하세요.");
    return notes.join(" / ");
  });
  return <section aria-label="전체 여정 수하물 요약" className="mb-5 border-b border-[#dfebf1] pb-5 sm:p-2 sm:pb-6">
    <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{segments.length > 1 ? "전체 여정 공통 수하물" : "내 항공편 수하물"}</h2>
    <p className="mt-1 text-sm text-[#476476]">1인 기준 · 입력한 항공편과 좌석의 기본 허용량이에요. 추가 구매와 회원 혜택은 제외했어요.</p>
    <div className="mt-4 mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(row => row.choices.length > 0 && <div key={row.id} className="grid content-start gap-1 text-sm font-bold text-[#36566b]">
        {row.label} · {row.info?.name ?? row.flight.airline}
        <p className="text-base text-[#112d42]">{row.choices.find(o => o.id === row.fare)?.label ?? "좌석 정보가 없어요"}</p>
        {!row.fare && onSeat && <button type="button" className="justify-self-start underline underline-offset-4" onClick={() => onSeat(row.id)}>좌석 입력하기</button>}
      </div>)}
    </div>
    <div aria-live="polite">
      {rules.some(r=>r.provisional) && <p className="mb-2 font-bold text-[#934218]">과거 약관 참고값 포함 · 실제 항공권을 확인하세요.</p>}
      {summary ? <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-[#eaf4fa] p-4 text-[#163f58]">
          <dt className="text-sm font-bold">기내 수하물</dt>
          <dd className="my-1 text-xl font-extrabold">{summary.cabin}</dd>
          <dd className="text-sm">{summary.size}</dd>
          <dd className="text-sm">{summary.extra}</dd>
        </div>
        <div className="rounded-2xl bg-[#fff2e7] p-4 text-[#833d14]">
          <dt className="text-sm font-bold">무료 위탁 수하물</dt>
          <dd className="my-1 text-xl font-extrabold">{summary.noBag && segments.length > 1 ? "모든 구간에 공통으로 포함된 짐은 없어요" : summary.checked}</dd>
          <dd className="text-sm">{summary.noBag ? "위탁이 포함되지 않은 구간을 아래에서 확인하세요." : summary.checkedSize}</dd>
        </div>
      </dl> : <p className="rounded-xl bg-[#eef5f8] p-4">{rows.some(row => row.issue) ? "확인하지 못한 구간이 있어 전체 기준을 계산할 수 없어요." : "모든 구간의 좌석을 입력하면 기내·위탁 허용량이 여기에 표시돼요."}</p>}
      {warnings.some(Boolean) ? <div className="mt-4">
        <h3 className="font-bold text-[#993b10]">주의할 구간</h3>
        {rows.map((row,i) => warnings[i] && <p key={row.id} className="mt-2 flex flex-wrap gap-x-3 text-sm leading-6">
          <strong>{row.label}</strong><span>{warnings[i]}</span>
        </p>)}
      </div> : summary && segments.length > 1 && <p className="mt-3 text-sm text-[#36566b]">입력한 좌석에서 추가로 주의할 구간이 없어요.</p>}
    </div>
    <h3 className="mt-6 mb-2 text-lg font-bold">구간별 수하물 비교</h3>
    <div className="divide-y divide-[#dbe7ee] border-y border-[#dbe7ee]">
      {rows.map(row=>{
        const r=row.rule, info=row.info, single=r && summarize([r]);
        return <details key={row.id} className="group">
          <summary className="grid cursor-pointer grid-cols-2 items-center gap-2 py-3 hover:bg-[#f5f9fb] sm:grid-cols-[1.35fr_1fr_1fr_auto]">
            <span className="col-span-2 grid text-sm sm:col-span-1"><b>{row.label}</b>{info?.name ?? row.flight.airline}</span>
            <span className="grid text-sm text-[#17445e]">기내<b>{!r?"확인 필요":r.count ? `${r.count}개 · 합계 ${r.kg} kg`:"개인 소지품만"}</b></span>
            <span className="grid text-sm text-[#884318]">무료 위탁<b>{single?.noBag ? "미포함" : single?.checked ?? "확인 필요"}</b></span>
            <span className="text-sm font-bold text-[#356785] group-open:hidden">상세 규정 ＋</span>
            <span className="hidden text-sm font-bold text-[#356785] group-open:block">접기 −</span>
          </summary>
          {row.issue ? <p className="pb-3">{row.issue}</p> : info ?
          <div className="mb-4 rounded-xl bg-[#f3f8fa] p-4 leading-7">
            <strong>{info.region} · {row.choices.find(c=>c.id===row.fare)?.label ?? "좌석 정보가 없어요"}</strong>
            {single && r && <>
              <p>기내 · {single.cabin} · {single.size}</p>
              <p>{single.extra}</p>
              <p>무료 위탁 · {single.checked}{!single.noBag && " · "+single.checkedSize}</p>
            </>}
            <p className="text-sm text-[#476476]">{info.note}</p>
          </div> :
          <BaggageCard flight={row.flight} fare={row.fare} className="mb-4 rounded-xl bg-[#f7fafc] p-4 [&_h2]:hidden"/>}
          {info && <a className="mb-4 inline-block text-sm underline" href={info.source} target="_blank" rel="noreferrer">{info.sourceLabel}</a>}
        </details>;
      })}
    </div>
  </section>;
}
