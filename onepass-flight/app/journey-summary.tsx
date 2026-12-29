import { airlineLabel } from "../lib/airline-name";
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
  return <section aria-label="전체 여정 수하물 요약" className="mb-5 border-b border-[#dfebf1] pb-5 sm:p-2 sm:pb-6">
    <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{segments.length > 1 ? "전체 여정 공통 수하물" : "내 항공편 수하물"}</h2>
    <p className="mt-1 text-sm text-[#476476]">1인 기준 · 입력한 항공편과 좌석의 기본 허용량이에요. 추가 구매와 회원 혜택은 제외했어요.</p>
    <div className="mt-4 mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(row => row.choices.length > 0 && <div key={row.id} className="grid content-start gap-1 text-sm font-bold text-[#36566b]">
        {row.label} · {row.info?.name ?? airlineLabel(row.flight)}
        <p className="text-base text-[#112d42]">{row.choices.find(o => o.id === row.fare)?.label ?? "좌석 정보가 없어요"}</p>
        {!row.fare && onSeat && <button type="button" className="justify-self-start underline underline-offset-4" onClick={() => onSeat(row.id)}>좌석 입력하기</button>}
      </div>)}
    </div>
    <div aria-live="polite">
      {rules.some(r=>r.provisional) && <p className="mb-2 font-bold text-[#934218]">과거 약관 참고값 포함 · 실제 항공권을 확인하세요.</p>}
      {summary && checked ? <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-[#eaf4fa] p-4 text-[#163f58]">
          <dt className="text-sm font-bold">기내 수하물</dt>
          <dd className="my-1 text-xl font-extrabold">{combinedTotal
            ? cabinTotalLabel(Math.min(...rules.map(r => r.count)), Math.min(...rules.map(r => r.kg)), trinityOnly)
            : summary.cabin}</dd>
          <dd className="text-sm">{trinityOnly ? `가방당 ${trinityCabinSize}`
            : koreanOnly ? `가방당 ${koreanCabinSize}` : summary.size}</dd>
          <dd className="text-sm">{summary.extra}</dd>
          {segments.length > 1 && weightChecks.size > 0 && (
            <dd className="mt-2 text-sm font-bold text-[#934218]">
              {[...weightChecks].join(" · ")} 개인 소지품 무게는 별도 확인이 필요해요.
            </dd>
          )}
        </div>
        <div className="rounded-2xl bg-[#fff2e7] p-4 text-[#833d14]">
          <dt className="text-sm font-bold">무료 위탁 수하물{free.length>0 && paid.length>0 && ` · ${rows.length}구간 중 ${free.length}구간 포함`}</dt>
          <dd className="my-1 text-xl font-extrabold">{checked.checked}</dd>
          <dd className="text-sm">{!checked.noBag ? checked.checkedSize
            : `${segments.length > 1 ? "모든 구간에서 " : ""}위탁 수하물이 유료예요.`}</dd>
          {free.length>0 && paid.length>0 && (
            <dd className="mt-2 text-sm font-bold text-[#934218]">{topic(paid.join(" · "))} 위탁 수하물이 유료예요.</dd>
          )}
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
        const combined = isJejuAirDomestic(row.flight) || ((row.trinity || isKoreanAirFlight(row.flight) || isAirFranceLisbon(row.flight)) && r?.personalItem && r.count);
        const cabinSource = info?.source === eastar.sources.checked ? eastar.sources.carryOn
          : info?.source === aeroK.sources.checked ? aeroK.sources.carryOn
          : info?.source === jinAir.sources.domestic ? jinAir.sources.carryOn : null;
        return <details key={row.id} className="group">
          <summary className="grid cursor-pointer grid-cols-2 items-center gap-2 py-3 hover:bg-[#f5f9fb] sm:grid-cols-[1.35fr_1fr_1fr_auto]">
            <span className="col-span-2 grid text-sm sm:col-span-1"><b>{row.label}</b>{info?.name ?? airlineLabel(row.flight)}</span>
            <span className="grid text-sm text-[#17445e]">{combined || r?.personalGuidance || r?.personalSumCm ? "기내 수하물" : "기내"}<b>{!r ? "확인 필요"
              : combined ? cabinTotalLabel(r.count, r.kg, row.trinity)
              : r.personalGuidance || r.personalSumCm ? single?.cabin
              : r.count ? `${r.count}개 · ${r.separateWeights?"":"합계 "}${r.kg} kg` : "개인 소지품만"}</b></span>
            <span className="grid text-sm text-[#884318]">무료 위탁<b>{single?.noBag ? "미포함" : single?.checked ?? "확인 필요"}</b></span>
            <span className="text-sm font-bold text-[#356785] group-open:hidden">상세 규정 ＋</span>
            <span className="hidden text-sm font-bold text-[#356785] group-open:block">접기 −</span>
          </summary>
          {row.issue ? <p className="pb-3">{row.issue}</p> : info ?
          <div className="mb-4 rounded-xl bg-[#f3f8fa] p-4 leading-7">
            <strong>{info.region} · {row.choices.find(c=>c.id===row.fare)?.label ?? "좌석 정보가 없어요"}</strong>
            {single && r && <>
              {row.trinity ? <>
                <p>{combined ? cabinTotalLabel(r.count, r.kg, true) : single.cabin}</p>
                <p>가방당 {trinityCabinSize}</p>
              </> : <p>{single.cabin} · {single.size}</p>}
              <p>{single.extra}</p>
              <p>무료 위탁 · {single.checked}{!single.noBag && " · "+single.checkedSize}</p>
            </>}
            <p className="text-sm text-[#476476]">{info.note}</p>
          </div> :
          <BaggageCard flight={row.flight} fare={row.fare} className="mb-4 rounded-xl bg-[#f7fafc] p-4 [&_h2]:hidden"/>}
          {cabinSource && <a className="mb-4 mr-3 inline-block text-sm underline" href={cabinSource} target="_blank" rel="noreferrer">공식 기내 수하물 안내</a>}
          {info?.source === tap.sources.baggage && <a className="mb-4 mr-3 inline-block text-sm underline" href={tap.sources.checked} target="_blank" rel="noreferrer">공식 위탁 수하물 안내</a>}
          {info && <a className="mb-4 inline-block text-sm underline" href={info.source} target="_blank" rel="noreferrer">{info.sourceLabel}</a>}
          {r && <p className="mb-4 text-sm text-[#476476]">{checkedNote(row.flight)}</p>}
        </details>;
      })}
    </div>
  </section>;
}
