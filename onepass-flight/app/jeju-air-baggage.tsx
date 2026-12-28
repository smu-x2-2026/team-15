"use client";

import type { Flight } from "../lib/flight";

export const jejuAirFares = [
  { id: "basic", label: "베이직", checkedKg: 0 },
  { id: "standard", label: "스탠다드", checkedKg: 15 },
  { id: "biz-lite", label: "BIZ LITE", checkedKg: 30 },
] as const;

const carryOn = "https://www.jejuair.net/ko/linkService/boardingProcessGuide/cabinBaggage.do";
const checked = "https://www.jejuair.net/ko/linkService/boardingProcessGuide/trustBaggage.do";

export function isJejuAirDomestic(flight: Flight) {
  const jejuAir = flight.airline
    ? /^(Jeju\s*Air|제주항공)(?:\s|$)/i.test(flight.airline)
    : /^(7C|JJA)\d/.test(flight.number);
  return jejuAir && [flight.departure, flight.arrival].every(({ icao, code }) =>
    icao ? icao.startsWith("RK") : code === "GMP" || code === "CJU");
}

export function JejuAirBaggage({ fare, onFareChange }: { fare: string; onFareChange: (fare: string) => void }) {
  const selected = jejuAirFares.find(({ id }) => id === fare);

  return <>
    <label className="mt-4 grid gap-2 text-sm font-bold text-[#36566b]">
      제주항공 운임
      <select className="w-full rounded-xl border border-[#c6d9e4] bg-[#eef5f8] p-3 text-base text-[#112d42]"
        value={fare} onChange={(event) => onFareChange(event.target.value)}>
        <option value="">예약 확인서의 운임을 선택하세요</option>
        {jejuAirFares.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    <div aria-live="polite" className="mt-4">
      {selected && <dl className="grid gap-3">
        <div className="rounded-xl bg-[#eef5f8] p-3.5">
          <dt className="text-sm font-bold text-[#36566b]">기내 수하물</dt>
          <dd className="mt-1 font-bold">기내 가방 1개 + 개인 소지품 1개 · 합계 10 kg 이내</dd>
          <dd className="mt-1 text-sm">기내 캐리어 55 × 40 × 20 cm 이내</dd>
          <dd className="mt-1 text-sm">개인 소지품 40 × 30 × 15 cm 이내</dd>
        </div>
        <div className="rounded-xl bg-[#fff2e7] p-3.5">
          <dt className="text-sm font-bold text-[#884318]">무료 위탁 수하물 · 국내선</dt>
          <dd className="mt-1 font-bold">{selected.checkedKg ? `총 ${selected.checkedKg} kg 이내` : "미포함 · 별도 구매"}</dd>
          <dd className="mt-1 text-sm">가방당 세 변 합 158 cm 이내 · 개당 최대 32 kg</dd>
        </div>
      </dl>}
    </div>
    <p className="mt-4 text-sm leading-relaxed text-[#395766]">제주항공 국내선 운항 기준이에요. 운임과 추가 구매 내역은 예약 확인서에서 확인하세요.</p>
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
      <a href={carryOn} className="underline underline-offset-4" target="_blank" rel="noreferrer">공식 기내 규정</a>
      <a href={checked} className="underline underline-offset-4" target="_blank" rel="noreferrer">공식 위탁 규정</a>
    </div>
  </>;
}