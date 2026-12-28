"use client";

import type { Flight } from "../lib/flight";

export const airFranceFares = [
  ["basic", "일반석 · Basic"],
  ["light", "일반석 · Light"],
  ["standard", "일반석 · Standard"],
  ["flex", "일반석 · Flex"],
] as const;
const baggageUrl = "https://wwws.airfrance.fr/en/information/bagages/bagage-cabine-soute";
const extraUrl = "https://wwws.airfrance.fr/en/information/bagages/bagages-supplementaires-plus-grands-plus-lourds";

export function isAirFranceLisbon(flight: Flight) {
  return /^Air France(?:\s|$)|^에어프랑스/i.test(flight.airline ?? "") &&
    [flight.departure.code, flight.arrival.code].sort().join("-") === "CDG-LIS";
}

export function AirFranceBaggage({ fare, onFareChange }: { fare: string; onFareChange: (fare: string) => void }) {
  const basic = fare === "basic";
  const includesChecked = fare === "standard" || fare === "flex";

  return <>
    <label className="mt-4 grid gap-2 text-sm font-bold text-[#36566b]">
      에어프랑스 운임
      <select className="w-full rounded-xl border border-[#c6d9e4] bg-[#eef5f8] p-3 text-base text-[#112d42]"
        value={fare} onChange={(event) => onFareChange(event.target.value)}>
        <option value="">예약 확인서의 운임을 선택하세요</option>
        {airFranceFares.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    <div aria-live="polite" className="mt-4">
      {fare && <dl className="grid gap-3">
        <div className="rounded-xl bg-[#eef5f8] p-3.5">
          <dt className="text-sm font-bold text-[#36566b]">기내 수하물</dt>
          <dd className="mt-1 font-bold">{basic ? "개인 소지품 1개 · 기내 캐리어 미포함" : "기내 가방 1개 + 개인 소지품 1개 · 합계 12 kg 이내"}</dd>
          <dd className="mt-1 text-sm">개인 소지품 40 × 30 × 15 cm 이내</dd>
          {!basic && <dd className="mt-1 text-sm">기내 가방 55 × 35 × 25 cm 이내 (손잡이·바퀴 포함)</dd>}
          {basic && <dd className="mt-1 text-sm">기내 가방은 별도 구매 가능해요. 구매 시 개인 소지품과 합계 12 kg 이내예요.</dd>}
        </div>
        <div className="rounded-xl bg-[#fff2e7] p-3.5">
          <dt className="text-sm font-bold text-[#884318]">무료 위탁 수하물</dt>
          <dd className="mt-1 font-bold">{includesChecked ? "1개 · 23 kg 이내" : "미포함 · 별도 구매"}</dd>
          <dd className="mt-1 text-sm">{includesChecked ? "가방당 세 변 합 158 cm 이내" : "일반석 추가 위탁 기준: 가방당 23 kg · 세 변 합 158 cm 이내"}</dd>
        </div>
      </dl>}
    </div>
    <p className="mt-4 text-sm leading-relaxed text-[#395766]">파리 샤를드골–리스본 에어프랑스 운항 일반석 기준이에요. 예약 확인서에서 실제 포함량을 확인하세요.</p>
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
      <a href={baggageUrl} className="underline underline-offset-4" target="_blank" rel="noreferrer">공식 수하물 규정</a>
      <a href={extraUrl} className="underline underline-offset-4" target="_blank" rel="noreferrer">추가 수하물 안내</a>
    </div>
  </>;
}