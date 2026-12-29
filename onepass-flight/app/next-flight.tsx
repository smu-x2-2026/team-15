import { airlineLabel } from "../lib/airline-name";
import { OfficialLink, OfficialStatus } from "./official-status";
import { BookingLinks } from "./booking-links";
import { FlightPath } from "./flight-path";
import { useEffect, useState } from "react";
import type { Airport, Flight } from "../lib/flight";
import { checkInRule } from "./check-in-panel";
import { disruption, revisedClock, uncertainCancel } from "../lib/flight-updates";
import { departureInstant, localTimeBeforeDeparture, minutesBeforeDeparture } from "../lib/check-in-time";
import { checkInState, timeLeft } from "../lib/next-flight";

export function useTravelClock() {
  const [now,setNow] = useState(0);
  useEffect(()=>{
    let timer:number;
    function refresh() {
      window.clearTimeout(timer);
      const time=Date.now();
      setNow(time);
      timer=window.setTimeout(refresh,60000-time%60000+10);
    }
    refresh();
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("pageshow",refresh);
    window.addEventListener("focus",refresh);
    return ()=>{
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange",refresh);
      window.removeEventListener("pageshow",refresh);
      window.removeEventListener("focus",refresh);
    };
  },[]);
  return now;
}

type Props = {
  next:{flight:Flight;at:number;journey:{demo:boolean}};
  now:number; uncertain:boolean; href?:string;
};

// "2027-04-01 12:05" becomes "4월 1일 12:05".
const korean=(local:string|null)=>local && `${+local.slice(5,7)}월 ${+local.slice(8,10)}일${local.slice(10)}`;

function Side({airport,time,end}:{airport:Airport;time?:string|null;end?:boolean}) {
  return <div className={"min-w-0 "+(end?"text-right":"")}>
    <strong className="block text-[32px] leading-tight tracking-tight sm:text-[44px]">{airport.code}</strong>
    <span className="text-base font-medium tabular-nums sm:text-lg">{time?.slice(11,16) ?? "--:--"}</span>{" "}
    <span className="block max-w-28 truncate text-sm text-sub sm:inline-block sm:max-w-64 sm:align-bottom" title={airport.name}>{airport.name}</span>
  </div>;
}

export function Upcoming({next,now,uncertain,href}:Props) {
  const {flight:f,at,journey}=next;
  const {departure,arrival}=f;
  const rule=checkInRule(f);
  const planned=departureInstant(departure);
  const change=disruption(f);
  const state=uncertainCancel(f)||!Number.isFinite(planned)?"항공사 확인":checkInState(planned,now,rule?.opens??null,rule?.closesOnline??null);
  const seatDependent = rule?.reservedSeatOpens && state==="시작 전" &&
    now >= planned - rule.reservedSeatOpens * 60000;
  const dep=departure.scheduledLocal?.slice(0,16).replace("T"," ") ?? localTimeBeforeDeparture(departure,0);
  const deadline=(minutes:number|null)=>minutes===null?"항공사 확인":
    korean(localTimeBeforeDeparture(departure,minutes)) ?? minutesBeforeDeparture(minutes);
  const arr=revisedClock(arrival) ?? arrival.scheduledLocal?.slice(0,16).replace("T"," ");
  return <section aria-label="다음 항공편" className="rounded-3xl bg-gradient-to-b from-[#eef5f8] to-[#f7fafb] p-5 sm:px-8 sm:py-7">
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
      <h2 className="text-base font-bold">{journey.demo?"예시 · ":""}다음 항공편</h2>
      <span className="rounded-full bg-white px-3 py-1 font-medium text-navy">{at>now && !uncertainCancel(f)?"출발까지 "+timeLeft(at-now):"운항 재확인 필요"}</span>
      {change && <span className="rounded-full bg-warm px-3 py-1 font-medium text-warn">{change}</span>}
      <span className="w-full sm:ml-auto sm:w-auto"><OfficialLink flight={f}/></span>
    </div>
    <p className="mt-2 flex flex-wrap gap-x-2 text-[15px] text-sub tabular-nums">
      <span>{dep?korean(dep)!.split(" ").slice(0,2).join(" "):f.departureDate+" · 현지 시각 미제공"} · {airlineLabel(f)} {f.number}</span>
      {change && <span className="font-medium text-warn">{dep && "기존 "+korean(dep)+" · "}{revisedClock(departure)?korean(revisedClock(departure))+" 출발 예상":"변경 시각 확인 필요"}</span>}
    </p>
    <div className="mt-2 mb-5 grid grid-cols-[auto_minmax(48px,1fr)_auto] items-center gap-4 sm:gap-7">
      <Side airport={departure} time={revisedClock(departure)??dep}/>
      <FlightPath tone="bg-[#f2f7f9]"/>
      <Side airport={arrival} time={arr} end/>
    </div>
    <div className="flex flex-wrap items-center gap-x-10 gap-y-4 border-t border-[#dbe6eb] pt-5">
      <dl className="flex grow flex-wrap gap-x-7 gap-y-3 sm:gap-x-11 [&_dd]:font-medium [&_dd]:tabular-nums sm:[&_dd]:text-[17px] [&_dt]:text-sm [&_dt]:text-sub">
        <div><dt>온라인 체크인</dt><dd className={state==="체크인 가능 시간"?"text-[#006859]":state==="시작 전"&&!seatDependent?"":"text-warn"}>{seatDependent ? "좌석 사전 지정 시 체크인 가능" : state}</dd></div>
        {rule && <>
          {rule.reservedSeatOpens && <div><dt>사전 지정 시 시작</dt><dd>{deadline(rule.reservedSeatOpens)}</dd></div>}
          <div><dt>{rule.reservedSeatOpens ? "무작위 배정 시 시작" : "시작"}</dt><dd>{deadline(rule.opens)}</dd></div>
          <div><dt>마감</dt><dd>{deadline(rule.closesOnline)}</dd></div>
        </>}
      </dl>
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto [&>div]:grow">
        {href && <a className="inline-flex min-h-12 grow items-center justify-center rounded-xl bg-white px-5 font-medium text-navy hover:bg-sky" href={href}>전체 일정 보기</a>}
        <BookingLinks flight={f} demo={journey.demo} compact primary/>
      </div>
    </div>
    <div className="mt-4 text-sm leading-6 text-sub">
      {!rule && <p>{f.codeshare?"공동운항편이에요. 실제 운항사에서 시간을 확인하세요.":"이 구간의 시간은 항공사 예약 내역에서 확인하세요."}</p>}
      <p>{departure.code} 현지 시각 · {journey.demo?"시연용 일정":f.status==="Manual"?"직접 입력한 일정 · 운항 미확인":"조회 당시 예정 시각과 항공사 일반 규정 기준"}</p>
      {!journey.demo && <OfficialStatus flight={f} demo={false} notice linked/>}
      {change && <p className="font-medium text-warn">체크인은 원래 예정 시각 기준이에요. 항공사에서 마감 시각을 다시 확인하세요.</p>}
      {f.codeshare===null && rule && <p>표시된 항공사가 직접 운항하는 경우의 안내예요.</p>}
      {uncertain && <p>출발 시각이 불분명한 구간은 제외했어요. 전체 일정도 확인하세요.</p>}
    </div>
  </section>;
}
