"use client";

import { airlineLabel } from "../lib/airline-name";
import { useId } from "react";
import { AirFranceBaggage } from "./air-france-baggage";
import { JejuAirBaggage } from "./jeju-air-baggage";
import { isAirFranceLisbon, isJejuAirDomestic } from "../lib/baggage-rules";
import type { Flight } from "../lib/flight";
import { cabinTotalLabel, common, koreanAir as rules, koreanCabinSize, personalItemSize } from "../lib/airline-rules";
import {
  isKoreanAirFlight, koreanAirAllowance, koreanAirCarryOn, koreanAirChecked,
  type KoreanAirFare,
} from "../lib/korean-air-baggage";

export function BaggageCard({ flight, className, segment, fare }: {
  flight: Flight; className: string; segment?: number; fare: string;
}) {
  const headingId = useId();
  const airFrance = isAirFranceLisbon(flight);
  const koreanAir = isKoreanAirFlight(flight);
  const allowance = koreanAir && fare ? koreanAirAllowance(flight, fare as KoreanAirFare) : null;

  return (
    <section className={className} aria-labelledby={headingId}>
      {segment !== undefined && <p className="mb-1 text-sm font-bold text-[#884318]">구간 {segment} · {airlineLabel(flight) ?? "항공사 미제공"} · {flight.number}</p>}
      <h2 id={headingId} className="text-xl font-bold">{segment === undefined ? "수하물 규정" : `${flight.departure.code} → ${flight.arrival.code}`}</h2>
      {isJejuAirDomestic(flight) && flight.codeshare !== true ? <JejuAirBaggage fare={fare} /> :
        airFrance && flight.codeshare !== true ? <AirFranceBaggage fare={fare} /> : !koreanAir || flight.codeshare === true ? (
        <p className="mt-2 text-sm leading-relaxed text-[#395766]">
          {flight.codeshare === true
            ? "공동운항편은 실제 운항사와 발권 조건에 따라 적용 규정이 달라요. 예약 확인서에서 허용량을 확인하세요."
            : "이 구간의 수하물 허용량은 예약 확인서에서 확인하세요."}
        </p>
      ) : (
        <>
          <div aria-live="polite" className="mt-4">
            {allowance && (
              <dl className="grid gap-3">
                <div className="rounded-xl bg-[#eef5f8] p-3.5">
                  <dt className="text-sm font-bold text-[#36566b]">기내 수하물</dt>
                  <dd className="mt-1 font-bold">{allowance.carryOn.personalItem
                    ? cabinTotalLabel(allowance.carryOn.count, allowance.carryOn.kg)
                    : `가방 ${allowance.carryOn.count}개 · 합계 ${allowance.carryOn.kg} kg 이내`}</dd>
                  <dd className="mt-1 text-sm leading-relaxed">가방당 {koreanCabinSize}</dd>
                  {allowance.carryOn.personalItem && <dd className="mt-1 text-sm">
                    개인 소지품 1개 · {personalItemSize} 이내
                  </dd>}
                </div>
                <div className="rounded-xl bg-[#fff2e7] p-3.5">
                  <dt className="text-sm font-bold text-[#884318]">무료 위탁 수하물{allowance.checked && ` · ${allowance.checkedLabel}`}</dt>
                  {allowance.checked ? (
                    <>
                      <dd className="mt-1 font-bold">{allowance.checked.allowance}
                        {allowance.brazilEconomy && <span className="block text-sm font-normal">2025년 6월 30일 이후 발권 기준</span>}
                      </dd>
                      {allowance.brazilEconomy && <dd className="mt-1 text-sm">2025년 6월 29일까지 발권한 경우 {rules.checked.brazilBefore20250630.pieces}개 · 개당 {rules.checked.brazilBefore20250630.perBagKg} kg 이내</dd>}
                      <dd className="mt-1 text-sm">가방당 세 변 합 {common.checkedSumCm} cm 이내</dd>
                    </>
                  ) : <dd className="mt-1 text-sm">공항 정보가 부족해 위탁 기준을 특정할 수 없어요. 예약 확인서를 확인하세요.</dd>}
                </div>
              </dl>
            )}
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[#395766]">
            {flight.codeshare === null && "대한항공이 직접 운항하는 경우의 기준이에요. "}
            실제 항공권에 포함된 허용량은 전자항공권 확인증에서 확인하세요.
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
            <a href={koreanAirCarryOn} className="underline underline-offset-4" target="_blank" rel="noreferrer">공식 기내 규정</a>
            <a href={koreanAirChecked} className="underline underline-offset-4" target="_blank" rel="noreferrer">공식 위탁 규정</a>
          </div>
        </>
      )}
    </section>
  );
}
