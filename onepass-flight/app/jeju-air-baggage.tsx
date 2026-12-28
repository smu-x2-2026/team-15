"use client";

import type { Flight } from "../lib/flight";
import { cabinSize, common, jejuAir, personalItemSize } from "../lib/airline-rules";

export const jejuAirFares = jejuAir.fares;

export function isJejuAirDomestic(flight: Flight) {
  const jejuAir = flight.airline
    ? /^(Jeju\s*Air|제주항공)(?:\s|$)/i.test(flight.airline)
    : /^(7C|JJA)\d/.test(flight.number);
  return jejuAir && [flight.departure, flight.arrival].every(({ icao, code }) =>
    icao ? icao.startsWith("RK") : code === "GMP" || code === "CJU");
}

export function JejuAirBaggage({ fare }: { fare: string }) {
  const selected = jejuAirFares.find(({ id }) => id === fare);

  return <>
    <div aria-live="polite" className="mt-4">
      {selected && <dl className="grid gap-3">
        <div className="rounded-xl bg-[#eef5f8] p-3.5">
          <dt className="text-sm font-bold text-[#36566b]">기내 수하물</dt>
          <dd className="mt-1 font-bold">기내 가방 {jejuAir.carryOn.count}개 + 개인 소지품 1개 · 합계 {jejuAir.carryOn.kg} kg 이내</dd>
          <dd className="mt-1 text-sm">기내 캐리어 {cabinSize(jejuAir.carryOn)} 이내</dd>
          <dd className="mt-1 text-sm">개인 소지품 {personalItemSize} 이내</dd>
        </div>
        <div className="rounded-xl bg-[#fff2e7] p-3.5">
          <dt className="text-sm font-bold text-[#884318]">무료 위탁 수하물 · 국내선</dt>
          <dd className="mt-1 font-bold">{selected.checkedKg ? `총 ${selected.checkedKg} kg 이내` : "미포함 · 별도 구매"}</dd>
          <dd className="mt-1 text-sm">가방당 세 변 합 {common.checkedSumCm} cm 이내 · 개당 최대 {common.checkedMaxKg} kg</dd>
        </div>
      </dl>}
    </div>
    <p className="mt-4 text-sm leading-relaxed text-[#395766]">제주항공 국내선 운항 기준이에요. 운임과 추가 구매 내역은 예약 확인서에서 확인하세요.</p>
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
      <a href={jejuAir.sources.carryOn} className="underline underline-offset-4" target="_blank" rel="noreferrer">공식 기내 규정</a>
      <a href={jejuAir.sources.checked} className="underline underline-offset-4" target="_blank" rel="noreferrer">공식 위탁 규정</a>
    </div>
  </>;
}