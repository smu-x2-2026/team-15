import { airlineLabel } from "../lib/airline-name";
import { OfficialStatus } from "./official-status";
import { BookingLinks } from "./booking-links";
import { useEffect, useState } from "react";
import type { Flight } from "../lib/flight";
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
  now:number; uncertain:boolean; href?:string; simulated?:boolean;
};

export function Upcoming({next,now,uncertain,href,simulated}:Props) {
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
    localTimeBeforeDeparture(departure,minutes)?.slice(5).replace("-","/") ?? minutesBeforeDeparture(minutes);
  const demoTime=simulated?localTimeBeforeDeparture(departure,Math.round((planned-now)/60000)):null;
  return <section aria-label="다음 항공편" className="mb-4 overflow-hidden rounded-[24px] border border-[#dbe7ee] bg-white shadow-sm">
    <div className="vista text-white">
      <div className="bg-gradient-to-r from-[#092940]/80 to-[#092940]/20 px-5 py-5 sm:px-8">
        <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
          <h2>{journey.demo?"예시 · ":""}다음 항공편</h2>
          <span className="rounded-full bg-[#ffdfc3] px-3 py-1 text-[#773311]">{at>now && !uncertainCancel(f)?"출발까지 "+timeLeft(at-now):"운항 재확인 필요"}</span>
          {change && <span className="rounded-full bg-[#9c330f] px-3 py-1">{change}</span>}
        </div>
        <p className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{departure.code} → {arrival.code}</p>
        <p className="mt-1 break-words">{departure.name} → {arrival.name}</p>
        <p className="mt-2 flex flex-wrap gap-x-3 font-bold tabular-nums">
          <span>{change ? <>{dep && <span className="font-normal">기존 {dep} · </span>}{revisedClock(departure)?revisedClock(departure)+" 출발 예상":"변경 시각 확인 필요"}</> : dep ? dep+" 출발" : f.departureDate+" · 현지 시각 미제공"}</span>
          <span>{airlineLabel(f)} {f.number}</span>
        </p>
      </div>
    </div>
    <div className="grid items-center gap-3 px-5 py-4 sm:px-8 lg:grid-cols-[1fr_auto_minmax(0,1.35fr)] lg:gap-x-8">
      <div>
        <h3 className="font-bold">온라인 체크인</h3>
        <p className={state==="체크인 가능 시간"?"font-bold text-[#006859]":"font-bold text-[#994612]"}>{seatDependent ? "좌석 사전 지정 시 체크인 가능" : state}</p>
      </div>
      {rule ? <dl className="grid grid-cols-2 gap-3 sm:gap-8">
        {rule.reservedSeatOpens && <div><dt className="text-sm text-[#476476]">사전 지정 시 시작</dt><dd className="font-bold tabular-nums sm:text-lg">{deadline(rule.reservedSeatOpens)}</dd></div>}
        <div><dt className="text-sm text-[#476476]">{rule.reservedSeatOpens ? "무작위 배정 시 시작" : "시작"}</dt><dd className="font-bold tabular-nums sm:text-lg">{deadline(rule.opens)}</dd></div>
        <div><dt className="text-sm text-[#476476]">마감</dt><dd className="font-bold tabular-nums sm:text-lg">{deadline(rule.closesOnline)}</dd></div>
      </dl> : <p className="text-sm">{f.codeshare?"공동운항편이에요. 실제 운항사에서 시간을 확인하세요.":"이 구간의 시간은 항공사 예약 내역에서 확인하세요."}</p>}
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold">
        <BookingLinks flight={f} demo={journey.demo} compact/>
        {href && <a className="rounded-xl bg-[#103b53] px-4 py-2.5 text-white" href={href}>전체 일정 보기</a>}
      </div>
      <div className="text-sm text-[#476476] lg:col-span-full">
        {simulated && <p className="font-bold text-[#934218]">여행 중 체험 · {demoTime??"출발 3시간 전"} 기준</p>}
        <p>{departure.code} 현지 시각 · {journey.demo?"시연용 일정":f.status==="Manual"?"직접 입력한 일정 · 운항 미확인":"조회 당시 예정 시각과 항공사 일반 규정 기준"}</p>
        <OfficialStatus flight={f} demo={journey.demo} notice/>
        {change && <p className="font-bold text-[#934218]">체크인은 원래 예정 시각 기준이에요. 항공사에서 마감 시각을 다시 확인하세요.</p>}
        {f.codeshare===null && rule && <p>표시된 항공사가 직접 운항하는 경우의 안내예요.</p>}
        {uncertain && <p>출발 시각이 불분명한 구간은 제외했어요. 전체 일정도 확인하세요.</p>}
      </div>
    </div>
  </section>;
}
