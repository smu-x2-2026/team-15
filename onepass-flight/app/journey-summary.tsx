import { airlineLabel } from "../lib/airline-name";
import type { ReactNode } from "react";
import { carrier, policy } from "../lib/extra-airlines";
import { isAirFranceLisbon, isJejuAirDomestic, limits, options, summarize, type Segment } from "../lib/baggage-rules";
import { aeroK, cabinTotalLabel, eastar, jinAir, koreanCabinSize, tap, trinityCabinSize } from "../lib/airline-rules";
import { isKoreanAirFlight } from "../lib/korean-air-baggage";
import { airlineSource, checkedNote } from "../lib/baggage-source";
import { BaggageCard } from "./baggage-card";

export { limits, options, seatFor, summarize } from "../lib/baggage-rules";

// 은 follows a final consonant, 는 everything else.
const topic = (word:string) => {
  const code = word.charCodeAt(word.length-1)-0xac00;
  return word + (code>=0 && code<11172 && code%28 ? "은" : "는");
};

const bagIcon = "size-5 shrink-0 fill-none stroke-navy stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]";

// children sit between the shared limits and the flight by flight table.
export function JourneySummary({segments,onSeat,children}: {
  segments: Segment[]; onSeat?: (id:string) => void; children?: ReactNode;
}) {
  const rows = segments.map((s,i) => {
    const f = s.flight;
    const choices = options(f);
    const rule = limits(s);
    const issue = /^(canceled|cancelled)$/i.test(f.status ?? "") ? "결항 · 변경된 항공편을 확인하세요."
      : f.codeshare ? "공동운항 · 예약 확인서에서 실제 적용 규정을 확인하세요."
      : !choices.length ? "아직 지원하지 않는 구간이에요. 항공권에서 허용량을 확인하세요."
      : s.fare && !rule ? "공항 정보가 부족해 위탁 기준을 확인할 수 없어요." : "";
    return { ...s, rule, choices, issue, info:policy(f), trinity:carrier(f) === "TW",
      label:`${i+1}구간 · ${f.departure.code} → ${f.arrival.code} · ${f.number}` };
  });
  const rules = rows.flatMap(row => row.rule ? [row.rule] : []);
  const summary = rules.length === rows.length ? summarize(rules) : null;
  // When only some flights include a checked bag, show their shared limit and name the airlines that charge.
  const free = rows.filter(row => row.rule?.pieces && row.rule.total);
  const checked = summary && free.length ? summarize(free.flatMap(row => row.rule ? [row.rule] : [])) : summary;
  const airline = (row:typeof rows[number]) => airlineSource(row.flight)?.name ?? row.info?.name ?? airlineLabel(row.flight) ?? row.flight.number;
  const paid = [...new Set(rows.flatMap((row,i) => free.includes(row) ? []
    : [free.some(other => airline(other)===airline(row)) ? `${i+1}구간 ${airline(row)}` : airline(row)]))];
  const koreanOnly = rows.every(row => isKoreanAirFlight(row.flight));
  const trinityOnly = rows.every(row => row.trinity);
  const combinedTotal = rows.some(row => row.trinity || isJejuAirDomestic(row.flight) || isKoreanAirFlight(row.flight) || isAirFranceLisbon(row.flight)) &&
    rules.every(r => r.count && r.personalItem && !r.separateWeights && !r.unverifiedPersonal);
  const weightChecks = new Set(rows.flatMap(({rule, info}) =>
    rule?.separateWeights && rule.personalKg == null && info ? [info.name] : []
  ));
  const warnings = rows.map((row,i) => {
    const notes = [...(summary?.reasons[i] ?? [])];
    if (row.issue) notes.push(row.issue);
    else if (row.flight.codeshare === null) notes.push("표시된 항공사 직접 운항 기준으로 계산했어요. 실제 운항사를 확인하세요.");
    return notes.join(" / ");
  });
  const seatless = rows.filter(row => row.choices.length > 0 && !row.fare);
  return <section aria-label="전체 여정 수하물 요약">
    <h2 className="sr-only">{segments.length > 1 ? "전체 여정 공통 수하물" : "내 항공편 수하물"}</h2>
    <p className="mt-5 text-sm text-sub">1인 기준 · 입력한 항공편과 좌석의 기본 허용량이에요. 추가 구매와 회원 혜택은 제외했어요.</p>
    {seatless.map(row => <p key={row.id} className="mt-3 flex flex-wrap items-center gap-x-3 rounded-xl bg-warm px-4 py-2.5 text-sm text-warn">
      <span>{row.label} · 좌석 정보가 없어요</span>
      {onSeat && <button type="button" className="py-1 font-medium underline underline-offset-4" onClick={() => onSeat(row.id)}>좌석 입력하기</button>}
    </p>)}
    <div aria-live="polite">
      {rules.some(r=>r.provisional) && <p className="mt-3 text-sm font-medium text-warn">과거 약관 참고값 포함 · 실제 항공권을 확인하세요.</p>}
      {summary && checked ? <dl className="mt-4 grid gap-2.5 sm:grid-cols-2 sm:gap-3.5">
        <div className="rounded-[22px] bg-soft p-5 sm:px-7 sm:py-6">
          <dt className="flex items-center gap-2 font-medium"><svg viewBox="0 0 24 24" className={bagIcon} aria-hidden="true"><rect x="6" y="7" width="12" height="13" rx="2.5"/><path d="M9.5 7V4h5v3M10 11v5M14 11v5"/></svg>기내 수하물</dt>
          <dd className="mt-3 mb-1.5 text-2xl leading-snug font-bold tracking-[-.03em] sm:text-[27px]">{combinedTotal
            ? cabinTotalLabel(Math.min(...rules.map(r => r.count)), Math.min(...rules.map(r => r.kg)), trinityOnly)
            : summary.cabin}</dd>
          <dd className="text-sm text-sub">{trinityOnly ? `가방당 ${trinityCabinSize}`
            : koreanOnly ? `가방당 ${koreanCabinSize}` : summary.size}</dd>
          <dd className="text-sm text-sub">{summary.extra}</dd>
          {segments.length > 1 && weightChecks.size > 0 && (
            <dd className="mt-3.5 border-t border-[#e0e6ea] pt-3 text-sm font-medium text-warn">
              {[...weightChecks].join(" · ")} 개인 소지품 무게는 별도 확인이 필요해요.
            </dd>
          )}
        </div>
        <div className="rounded-[22px] bg-soft p-5 sm:px-7 sm:py-6">
          <dt className="flex items-center gap-2 font-medium"><svg viewBox="0 0 24 24" className={bagIcon} aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="2.5"/><path d="M9 8V5h6v3M4 13h16"/></svg>무료 위탁 수하물{free.length>0 && paid.length>0 && ` · ${rows.length}구간 중 ${free.length}구간 포함`}</dt>
          <dd className="mt-3 mb-1.5 text-2xl leading-snug font-bold tracking-[-.03em] sm:text-[27px]">{checked.checked}</dd>
          <dd className="text-sm text-sub">{!checked.noBag ? checked.checkedSize
            : `${segments.length > 1 ? "모든 구간에서 " : ""}위탁 수하물이 유료예요.`}</dd>
          {free.length>0 && paid.length>0 && (
            <dd className="mt-3.5 border-t border-[#e0e6ea] pt-3 text-sm font-medium text-warn">{topic(paid.join(" · "))} 위탁 수하물이 유료예요.</dd>
          )}
        </div>
      </dl> : <p className="mt-4 rounded-2xl bg-soft p-5">{rows.some(row => row.issue) ? "확인하지 못한 구간이 있어 전체 기준을 계산할 수 없어요." : "모든 구간의 좌석을 입력하면 기내·위탁 허용량이 여기에 표시돼요."}</p>}
    </div>
    {children}
    <h3 className="mt-9 text-[22px] font-bold tracking-tight">구간별 수하물 비교</h3>
    {!warnings.some(Boolean) && summary && segments.length > 1 && <p className="mt-1 text-sm text-sub">입력한 좌석에서 추가로 주의할 구간이 없어요.</p>}
    <div aria-hidden="true" className="mt-3 hidden grid-cols-[1.35fr_1.45fr_1fr_1.35fr_14px] gap-4 border-b border-line pb-2.5 text-[13px] text-sub md:grid">
      <span>구간</span><span>기내</span><span>무료 위탁</span><span>주의할 점</span>
    </div>
    <div className="divide-y divide-line border-b border-line">
      {rows.map((row,i)=>{
        const r=row.rule, info=row.info, single=r && summarize([r]);
        const combined = isJejuAirDomestic(row.flight) || ((row.trinity || isKoreanAirFlight(row.flight) || isAirFranceLisbon(row.flight)) && r?.personalItem && r.count);
        const cabinSource = info?.source === eastar.sources.checked ? eastar.sources.carryOn
          : info?.source === aeroK.sources.checked ? aeroK.sources.carryOn
          : info?.source === jinAir.sources.domestic ? jinAir.sources.carryOn : null;
        const fareLabel = row.choices.find(o => o.id === row.fare)?.label;
        return <details key={row.id}>
          <summary className="grid cursor-pointer grid-cols-[1fr_1fr_14px] items-center gap-x-3 gap-y-2 py-4 md:grid-cols-[1.35fr_1.45fr_1fr_1.35fr_14px] md:gap-x-4">
            <span className="col-span-2 grid text-sm text-sub md:col-span-1"><b className="text-[15px] text-ink">{row.label}</b>{info?.name ?? airline(row)}{fareLabel && ` · ${fareLabel}`}</span>
            <span className="grid self-start text-[15px] font-medium md:self-center"><span className="text-[13px] font-normal text-sub md:sr-only">{combined || r?.personalGuidance || r?.personalSumCm ? "기내 수하물" : "기내"}</span>{!r ? "확인 필요"
              : combined ? cabinTotalLabel(r.count, r.kg, row.trinity)
              : r.personalGuidance || r.personalSumCm ? single?.cabin
              : r.count ? `${r.count}개 · ${r.separateWeights?"":"합계 "}${r.kg} kg` : "개인 소지품만"}</span>
            <span className="grid justify-items-start self-start text-[15px] font-medium md:self-center"><span className="text-[13px] font-normal text-sub md:sr-only">무료 위탁</span>{single?.noBag ? <span className="rounded-full bg-warm px-2.5 py-0.5 text-[13px] text-warn">미포함</span> : single?.checked ?? "확인 필요"}</span>
            <span className={"col-span-3 text-[13px] leading-5 md:col-span-1 md:text-sm"+(warnings[i]?"":" hidden md:block")+(row.issue?" text-warn":" text-sub")}>{warnings[i].split(" / ").map(note => <span key={note} className="mr-2.5 inline-block md:mr-0 md:block">{note}</span>)}</span>
            <i className="chev col-start-3 row-start-1 justify-self-center md:col-start-5"/>
          </summary>
          {row.issue ? <p className="pb-3">{row.issue}</p> : info ?
          <div className="mb-4 rounded-2xl bg-soft p-4 text-[15px] leading-7 sm:p-5">
            <strong>{info.region} · {row.choices.find(c=>c.id===row.fare)?.label ?? "좌석 정보가 없어요"}</strong>
            {single && r && <>
              {row.trinity ? <>
                <p>{combined ? cabinTotalLabel(r.count, r.kg, true) : single.cabin}</p>
                <p>가방당 {trinityCabinSize}</p>
              </> : <p>{single.cabin} · {single.size}</p>}
              <p>{single.extra}</p>
              <p>무료 위탁 · {single.checked}{!single.noBag && " · "+single.checkedSize}</p>
            </>}
            <p className="text-sm text-sub">{info.note}</p>
          </div> :
          <BaggageCard flight={row.flight} fare={row.fare} className="mb-4 rounded-2xl bg-soft p-4 sm:p-5 [&_h2]:hidden [&_h2+div]:mt-0"/>}
          {cabinSource && <a className="mb-4 mr-3 inline-block text-sm underline" href={cabinSource} target="_blank" rel="noreferrer">공식 기내 수하물 안내</a>}
          {info?.source === tap.sources.baggage && <a className="mb-4 mr-3 inline-block text-sm underline" href={tap.sources.checked} target="_blank" rel="noreferrer">공식 위탁 수하물 안내</a>}
          {info && <a className="mb-4 inline-block text-sm underline" href={info.source} target="_blank" rel="noreferrer">{info.sourceLabel}</a>}
          {r && <p className="mb-4 text-sm text-sub">{checkedNote(row.flight)}</p>}
        </details>;
      })}
    </div>
  </section>;
}
