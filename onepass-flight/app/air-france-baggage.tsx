"use client";

import type { Flight } from "../lib/flight";
import { airFrance, cabinSize, common, personalItemSize } from "../lib/airline-rules";

export const airFranceFares = airFrance.fares;

export function isAirFranceLisbon(flight: Flight) {
  return /^Air France(?:\s|$)|^에어프랑스/i.test(flight.airline ?? "") &&
    [flight.departure.code, flight.arrival.code].sort().join("-") === "CDG-LIS";
}

export function AirFranceBaggage({ fare }: { fare: string }) {
  const selected = airFranceFares.find(({ id }) => id === fare);
  const basic = selected?.cabinBag === false;
  const { carryOn, checkedPerBagKg } = airFrance;

  return <>
    <div aria-live="polite" className="mt-4">
      {fare && <dl className="grid gap-3">
        <div className="rounded-xl bg-[#eef5f8] p-3.5">
          <dt className="text-sm font-bold text-[#36566b]">기내 수하물</dt>
          <dd className="mt-1 font-bold">{basic ? "개인 소지품 1개 · 기내 캐리어 미포함" : `기내 가방 ${carryOn.count}개 + 개인 소지품 1개 · 합계 ${carryOn.kg} kg 이내`}</dd>
          <dd className="mt-1 text-sm">개인 소지품 {personalItemSize} 이내</dd>
          {!basic && <dd className="mt-1 text-sm">기내 가방 {cabinSize(carryOn)} 이내 (손잡이·바퀴 포함)</dd>}
          {basic && <dd className="mt-1 text-sm">기내 가방은 별도 구매 가능해요. 구매 시 개인 소지품과 합계 {carryOn.kg} kg 이내예요.</dd>}
        </div>
        <div className="rounded-xl bg-[#fff2e7] p-3.5">
          <dt className="text-sm font-bold text-[#884318]">무료 위탁 수하물</dt>
          <dd className="mt-1 font-bold">{selected?.checkedPieces ? `${selected.checkedPieces}개 · ${checkedPerBagKg} kg 이내` : "미포함 · 별도 구매"}</dd>
          <dd className="mt-1 text-sm">{selected?.checkedPieces ? `가방당 세 변 합 ${common.checkedSumCm} cm 이내` : `일반석 추가 위탁 기준: 가방당 ${checkedPerBagKg} kg · 세 변 합 ${common.checkedSumCm} cm 이내`}</dd>
        </div>
      </dl>}
    </div>
    <p className="mt-4 text-sm leading-relaxed text-[#395766]">파리 샤를드골–리스본 에어프랑스 운항 일반석 기준이에요. 예약 확인서에서 실제 포함량을 확인하세요.</p>
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
      <a href={airFrance.sources.baggage} className="underline underline-offset-4" target="_blank" rel="noreferrer">공식 수하물 규정</a>
      <a href={airFrance.sources.fees} className="underline underline-offset-4" target="_blank" rel="noreferrer">추가 수하물 안내</a>
    </div>
  </>;
}