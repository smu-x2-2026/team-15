"use client";

import { useState } from "react";
import { isKoreanAirFlight } from "../lib/korean-air-baggage";
import { cabinSize, common, koreanAir, personalItemSize } from "../lib/airline-rules";
import { limits, type Segment } from "../lib/baggage-rules";
import { commonCabinSize, validSize } from "../lib/bag-size";
import { BagFigure } from "./bag-figure";

const blank = () => ({ mode:"both", kg:"", h:"", w:"", d:"" });
type Bag = ReturnType<typeof blank>;
const fields = [["kg","무게","kg"],["h","높이","cm"],["w","너비","cm"],["d","깊이","cm"]] as const;
const round = (n:number) => Math.round(n * 100) / 100;
const sum = (values:number[]) => round(values.reduce((a,b) => a+b,0));

export function assess(segment:Segment, bags:Bag[], cabin:boolean) {
  const {flight:f,fare} = segment;
  const list = bags.map((bag,i) => ({
    ...bag, n:i+1, sides:[+bag.h,+bag.w,+bag.d].sort((a,b) => b-a),
  })).filter(b => b.mode === "both" || b.mode === (cabin ? "cabin" : "hold"));
  if (!list.length) return { label:"선택한 가방 없음", notes:[] };
  const rule = limits(segment);
  if (!rule) {
    const reason = /^(Canceled|Cancelled)$/i.test(f.status ?? "") ? "결항된 항공편이에요."
      : f.codeshare ? "공동운항편의 예약 조건을 확인하세요."
      : !fare ? "내 일정에서 이 항공편을 수정해 좌석을 입력하세요. 미지원 구간은 항공권을 확인하세요." : "항공권에서 허용량을 확인하세요.";
    return {label:"확인 필요",notes:[reason]};
  }
  const notes:string[] = [];
  const total = sum(list.map(b => +b.kg));
  const max = cabin ? rule.kg : rule.total;
  if (max > 0 && total > max && !(cabin && rule.separateWeights)) notes.push(`합계 ${total} kg · ${round(total-max)} kg 초과`);
  let personalNote = '';
  if (cabin) {
    const small = rule.personalCm ?? common.personalItemCm;
    const personal = rule.personalItem && list.find(({sides}) => sides.every((side,i) => side<=small[i]));
    const main = list.filter(b => b !== personal);
    if (personal && rule.personalKg && +personal.kg>rule.personalKg) notes.push(`개인 소지품 ${rule.personalKg} kg 초과`);
    if (!rule.count && main.length) notes.push(`개인 소지품 1개만 포함 · ${rule.personalCm ? small.join(" × ")+" cm" : personalItemSize} 이내`);
    if (rule.count && main.length > rule.count) notes.push(`기내 가방 ${main.length-rule.count}개 초과` + (rule.personalItem ? " · 작은 소지품 1개만 별도 허용" : ""));
    if (rule.count) for (const b of main) {
      if (rule.separateWeights && +b.kg>rule.kg) notes.push(`가방 ${b.n} 무게 ${rule.kg} kg 초과`);
      if (rule.eachCabin && +b.kg>rule.eachCabin && rule.count>1) notes.push(`가방 ${b.n} 개당 ${rule.eachCabin} kg 초과`);
      const [x,y,z] = b.sides;
      if (isKoreanAirFlight(f) && sum(b.sides)<=koreanAir.carryOn.sumCm) continue;
      if (rule.sumOnlyCm && sum(b.sides)<=rule.sumOnlyCm) continue;
      if (rule.sumOnlyCm || x>(rule.height??common.cabinHeightCm) || y>rule.width || z>rule.depth) notes.push(`가방 ${b.n} 크기 초과 · ${cabinSize(rule)} 기준`);
    }
    if (personal && !notes.length) personalNote = `가방 ${personal.n}은 개인 소지품으로 계산`;
  } else {
    if (!rule.pieces || !rule.total) notes.push("무료 위탁 미포함 · 추가 구매 확인");
    else if (list.length > rule.pieces) notes.push(`무료 개수보다 ${list.length-rule.pieces}개 초과`);
    for (const b of list) {
      const size = sum(b.sides);
      const sizeLimit = rule.holdSize === undefined ? common.checkedSumCm : rule.holdSize;
      if (sizeLimit && size>sizeLimit) notes.push(`가방 ${b.n} 세 변 합 ${size} cm · ${round(size-sizeLimit!)} cm 초과`);
      if (+b.kg>rule.perBag && rule.pieces) notes.push(`가방 ${b.n} 무게 ${round(+b.kg-rule.perBag)} kg 초과`);
      if (+b.kg>common.checkedMaxKg) notes.push(`가방 ${b.n}은 ${common.checkedMaxKg} kg 초과 · 접수 가능 여부 확인`);
    }
  }
  const failed = notes.length>0;
  if (personalNote) notes.push(personalNote);
  if (f.codeshare === null) notes.push("표시된 항공사 직접 운항 가정 · 운항사 확인 필요");
  if (!cabin && rule.brazil) notes.push("발권일에 따라 달라요. 항공권 확인 필요");
  if (cabin && !isFinite(max)) notes.push("개인 소지품 무게 기준은 항공사 확인 필요");
  if (!cabin && rule.holdSize===null) notes.push("가방 크기는 항공사에서 확인하세요.");
  if (rule.provisional) notes.push("과거 약관 참고값 · 예약 내역 확인 필요");
  if (cabin && rule.unverifiedPersonal && list.length>rule.count) notes.push("별도 개인 소지품 허용 여부를 확인하세요.");
  const uncertain = rule.provisional || (!cabin && !failed && rule.holdSize===null) || (cabin && rule.unverifiedPersonal && list.length>rule.count) || f.codeshare === null || (!cabin && rule.brazil) || (cabin && !isFinite(max) && !failed);
  return {label:uncertain ? "확인 필요" : failed ? (!cabin && (!rule.total || !rule.pieces) ? "미포함" : "기준 초과") : "가능",notes};
}

export function BagCheck({segments}:{segments:Segment[]}) {
  const [bags,setBags] = useState([blank()]);
  const ready = bags.every(b => fields.every(([key]) => validSize(b[key])));
  const base = commonCabinSize(segments);
  function edit(i:number, changes:Partial<Bag>) {
    setBags(old => old.map((b,j) => i===j ? {...b,...changes} : b));
  }
  const results = ready ? segments.map(s => ({ ...s, checks:[assess(s,bags,true),assess(s,bags,false)] })) : [];
  return <details className="group mt-5">
    <summary className="flex cursor-pointer items-center justify-between gap-3 rounded-[20px] bg-navy px-5 py-4.5 text-white group-open:rounded-b-none sm:px-7 sm:py-5.5">
      <span><b className="text-[17px]">내 가방, 다 실을 수 있을까요?</b><span className="hidden text-sm text-[#c5d5de] sm:block">크기와 무게를 넣으면 구간마다 확인해 드려요.</span></span>
      <span className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-white px-4 text-sm font-medium text-navy sm:px-5 sm:text-[15px]"><span className="group-open:hidden">내 가방으로 확인하기</span><span className="hidden group-open:inline">접기</span></span>
    </summary>
    <div className="grid gap-4 rounded-b-[20px] border border-t-0 border-line bg-white p-4 sm:p-7">
      <p className="text-sm leading-6 text-sub">1인 기준으로 바퀴와 손잡이를 포함해 입력하세요. ‘둘 다 비교’는 같은 가방을 기내에 들고 탈 때와 부칠 때를 각각 계산해요. 나눠 가져간다면 가방마다 방법을 지정하세요.</p>
      {bags.map((b,i) => <fieldset key={i} className="min-w-0 rounded-2xl bg-soft p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between">
          <strong>가방 {i+1}</strong>
          {bags.length>1 && <button type="button" aria-label={`가방 ${i+1} 빼기`} className="px-2 text-sm underline" onClick={()=>setBags(bags.filter((_,j)=>j!==i))}>빼기</button>}
        </div>
        <div className="grid items-center gap-4 sm:grid-cols-[230px_minmax(0,1fr)]">
        <BagFigure name={`가방 ${i+1}`} bag={b} base={b.mode==="hold"?null:base}/>
        <div className="grid grid-cols-2 gap-3">
          <label className="col-span-2 grid gap-1 text-sm">가져가는 방법
            <select value={b.mode} className="w-full rounded-lg border border-edge bg-white p-2.5 text-base" onChange={e=>edit(i,{mode:e.target.value})}>
              <option value="both">둘 다 비교</option><option value="cabin">기내</option><option value="hold">위탁</option>
            </select>
          </label>
          {fields.map(([key,label,unit])=><label key={key} className="grid min-w-0 gap-1 text-sm">{label} ({unit})
            <input type="number" min="0.01" max="999" step="0.01" inputMode="decimal" aria-label={`가방 ${i+1} ${label} (${unit})`} className="w-full min-w-0 rounded-lg border border-edge bg-white p-2.5 text-base" value={b[key]} onChange={e=>edit(i,{[key]:e.target.value})}/>
          </label>)}
        </div>
        </div>
      </fieldset>)}
      <div className="flex justify-between">
        <button type="button" className="text-sm font-medium text-navy" onClick={()=>setBags([...bags,blank()])}>＋ 가방 추가</button>
        <button type="button" className="text-sm underline" onClick={()=>setBags([blank()])}>입력 초기화</button>
      </div>
      <div aria-live="polite" className="grid gap-3">
        {!ready ? <p className="text-sm text-sub">각 칸에 0.01~999 사이의 숫자를 소수점 둘째 자리까지 입력하면 결과가 표시돼요.</p> :
          results.map(({id,flight:f,checks},i)=><section key={id} className="border-t border-line pt-3">
            <h3 className="mb-2 font-bold">{i+1}구간 · {f.departure.code} → {f.arrival.code} · {f.number}</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {checks.map(({label,notes},j)=><div key={j} className={`rounded-xl p-3 ${label==="가능"?"bg-[#e7f6f2] text-[#10584c]":notes.length?"bg-warm text-warn":"bg-soft text-sub"}`}>
                <strong>{j?"무료 위탁":"기내 반입"} · {label}</strong>
                {notes.map(note=><p key={note} className="mt-1 text-sm">{note}</p>)}
              </div>)}
            </div>
          </section>)}
      </div>
      <p className="text-sm text-sub">입력한 좌석의 일반 가방 개수·무게·크기 기준이에요. 내용물 제한, 추가 구매, 회원 혜택은 반영하지 않아요.</p>
    </div>
  </details>;
}
