"use client";

import { airlineLabel } from "../lib/airline-name";
import { useEffect, useRef, useState } from "react";
import type { Airport, Flight } from "../lib/flight";
import { departureInstant } from "../lib/check-in-time";
import { nextDeparture } from "../lib/next-flight";
import { Upcoming, useTravelClock } from "./next-flight";
import { OfficialStatus } from "./official-status";
import { Alerts, FlightUpdates } from "./flight-updates";
import { cancelled, disruption, refreshable, revisedClock, simulateUpdate } from "../lib/flight-updates";
import { examples } from "../lib/examples";
import { twSource, ljSource } from "../lib/extra-airlines";
import { Library, TripControls } from "./trip-controls";
import { prefix, openToken, savedTrips, flightId, snapshot, remember, storageKey, localPrefix, editPrefix, StaleTrip, type LocalTrip, type SavedTrip } from "./trip-data";
import { BookingLinks } from "./booking-links";
import { airportChange, dayLabel, focusRow, tripDays, type DayState } from "../lib/trip-day";
import { FlightSearch, blank, type Row } from "./flight-search";
import { JourneySummary } from "./journey-summary";
import { useBaggage } from "./use-baggage";
import { BagCheck } from "./bag-check";
import { ExcessBaggage } from "./excess-baggage";
import { CheckInPanel } from "./check-in-panel";

const statusLabels: Record<string, string> = {
  Manual: "직접 입력", Expected: "운항 예정", Scheduled: "운항 예정", CheckIn: "체크인 중", Boarding: "탑승 중",
  GateClosed: "탑승 마감", Approaching: "착륙 접근 중", Departed: "출발", EnRoute: "운항 중", Arrived: "도착", Canceled: "결항",
  Cancelled: "결항", Delayed: "지연", Diverted: "회항", Unknown: "상태 미확인",
};

function point(airport: Airport) {
  const location = airport.location;
  if (!location || location.lat < -61 || location.lat > 85) return null;
  return { x: (location.lon + 180) * 1200 / 360, y: (85 - location.lat) * 500 / 146 };
}

function FlightMap({ departure, arrival }: Pick<Flight, "departure" | "arrival">) {
  const start = point(departure);
  const end = point(arrival);
  const crosses = Boolean(start && end && Math.abs(start.x - end.x) > 600);

  return (
    <figure className="min-w-0 rounded-2xl border border-[#dfebf1] bg-white p-4 sm:p-5">
      <figcaption className="mb-3 text-sm font-bold">여행 지도 <span className="font-normal text-[#507082]">· {departure.code} → {arrival.code}</span></figcaption>
      <svg viewBox="0 0 1200 500" className="block w-full rounded-xl bg-[#edf6fa]" role="img" aria-label={start && end ? `${departure.code}에서 ${arrival.code}까지의 여정` : "세계지도"}>
        <image href="/world.svg" width="1200" height="500" />
        {start && end && (
          <g stroke="#dd742f" strokeWidth="4" strokeDasharray="9 8" fill="none">
            {(crosses ? [-1200, 0, 1200] : [0]).map((shift) => {
              const x1 = start.x + shift;
              const x2 = end.x + shift + (crosses ? Math.sign(start.x - end.x) * 1200 : 0);
              const middleY = Math.max(10, Math.min(start.y, end.y) - Math.min(100, Math.abs(x2 - x1) * 0.22));
              return <path key={shift} d={`M ${x1} ${start.y} Q ${(x1 + x2) / 2} ${middleY} ${x2} ${end.y}`} />;
            })}
          </g>
        )}
        {[[start, departure.code, false], [end, arrival.code, true]].map(([location, code, destination]) => {
          if (!location || typeof location !== "object") return null;
          return <g key={String(code)} transform={`translate(${location.x}, ${location.y})`}>
            <circle r="10" fill={destination ? "#ff9849" : "#153f58"} stroke="white" strokeWidth="3" />
            <text x={location.x > 1080 ? -15 : 15} y={destination ? 24 : -12} textAnchor={location.x > 1080 ? "end" : "start"} paintOrder="stroke" stroke="white" strokeWidth="5" fill="#15354a" fontSize="25" fontWeight="bold">{String(code)}</text>
          </g>;
        })}
      </svg>
      <p className="mt-3 text-xs text-[#507082]">
        {(!start || !end) && "일부 공항의 지도 좌표가 제공되지 않았어요. "}
        지도 데이터 <a className="underline" href="https://www.naturalearthdata.com/">Natural Earth</a>
      </p>
    </figure>
  );
}

function AirportTime({ label, airport }: { label: string; airport: Airport }) {
  return <div className="min-w-0 rounded-xl bg-[#eef5f8] p-4">
    <dt className="text-sm text-[#507082]">{label}</dt>
    <dd className="mt-1 font-bold">{airport.code} <span className="font-normal">{airport.name !== airport.code && airport.name}</span></dd>
    <dd className="mt-1 text-sm">{airport.scheduledLocal?.slice(0, 16).replace("T", " ") ?? "예정 시각 미제공"}</dd>
  </div>;
}


type Segment = { id: string; flight: Flight; fare: string };

function ordered(legs: Segment[]) {
  const key = ({flight:f}: Segment) => {
    const exact = departureInstant(f.departure);
    return Number.isFinite(exact) ? exact : Date.parse((f.departure.scheduledLocal?.slice(0,16).replace(" ","T") || f.departureDate+"T00:00")+"Z");
  };
  return [...legs].sort((a,b) => key(a) - key(b));
}

function itineraryDates(segments: Segment[]) {
  if (!segments.length) return "";
  const start = segments[0].flight.departureDate;
  const last = segments[segments.length-1].flight;
  const end = last.arrival.scheduledLocal?.slice(0,10) || last.departureDate;
  return start.replaceAll("-", ".") + (start===end ? "" : " – "+(start.slice(0,4)===end.slice(0,4)?end.slice(5):end).replaceAll("-", "."));
}

function Stop({airport,fromDay}:{airport:Airport;fromDay?:string}) {
  const planned=airport.scheduledLocal?.slice(0,16).replace("T"," ");
  const time=revisedClock(airport)??planned;
  const shift=time && fromDay ? (Date.parse(time.slice(0,10))-Date.parse(fromDay))/86400000 : 0;
  return <span className="grid min-w-0">
    <span className="flex flex-wrap items-baseline gap-x-1.5 font-bold tabular-nums">
      <span className="text-lg sm:text-xl">{time?.slice(11,16) ?? "--:--"}</span>
      <span className="text-sm text-[#36566b]">{airport.code}</span>
      {!!shift && <span className="text-xs text-[#a74114]">{shift>0?"+":""}{shift}일</span>}
    </span>
    {time && time!==planned && <span className="text-xs font-bold text-[#a74114]">변경 예상 {planned && <s>{planned.slice(11)}</s>}</span>}
    <span className="truncate text-sm text-[#476476]" title={airport.name}>{airport.name}</span>
  </span>;
}

function Schedule({now,days,segments,demo,remove,nextFlight,saveJourney,editing,busy,editFlight}:{now:number;days:DayState[];editing:boolean;busy:boolean;editFlight:(s:Segment)=>void;saveJourney?:()=>void;nextFlight?:Flight;segments:Segment[];demo:boolean;remove:(id:string)=>void}) {
  const [expanded, setExpanded] = useState("");
  const focus = focusRow(days);
  return <ol className="divide-y divide-[#dbe7ee]" aria-label="전체 항공 일정">
    {segments.map(({id,flight:f},i)=>{
      const prev=segments[i-1]?.flight;
      const open=expanded===id;
      const status=disruption(f)||(!demo && f.status && statusLabels[f.status]);
      const day=days[i];
      const marked=i===focus;
      const full=open||editing||marked||!!disruption(f);
      return <li key={id} data-travel-focus={marked||undefined}>
        {prev && airportChange(prev,f) &&
          <p className="rounded-lg bg-[#fff4e9] px-3 py-1.5 text-sm text-[#884318]">
            이전 도착 공항({prev.arrival.code})과 다음 출발 공항({f.departure.code})이 달라요.
          </p>}
        <div className={marked?"my-2 rounded-2xl border-2 border-[#dd742f] bg-[#fff6eb] p-1":day==="past"?"[&_button_*]:text-[#507082]!":undefined}>
        <button aria-expanded={open} type="button" onClick={()=>setExpanded(open?"":id)}
          aria-current={f===nextFlight?"step":undefined} className="grid w-full items-center aria-current:bg-[#fff6eb] gap-x-3 gap-y-2 rounded-xl px-1 py-3 text-left hover:bg-[#f3f8fa] aria-expanded:bg-[#eef5f8] sm:px-3 md:grid-cols-[124px_1fr_2fr_125px]">
          <span className="flex items-center gap-2 text-sm font-bold tabular-nums">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#e8f2f7] text-xs text-[#16405a]">{i+1}</span>
            {f.departureDate.slice(5).replace("-","월 ")}일
            <span className="text-[#36566b] md:hidden">· {f.number} {airlineLabel(f)}</span>
          </span>
          <span className="hidden min-w-0 md:grid">
            <strong>{f.number}</strong>
            <span className="truncate text-sm text-[#507082]">{airlineLabel(f) || "항공사 미제공"}</span>
          </span>
          <span className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-5">
            <Stop airport={cancelled(f)?{...f.departure,revisedLocal:null,revisedUtc:null}:f.departure} fromDay={f.departureDate}/>
            <span className="text-xl text-[#cc6328]" aria-label="도착">→</span>
            <Stop airport={cancelled(f)?{...f.arrival,revisedLocal:null,revisedUtc:null}:f.arrival} fromDay={f.departureDate}/>
          </span>
          <span className="flex items-center justify-between gap-1 text-sm md:grid md:justify-items-end md:justify-end">
            <span className="flex flex-wrap items-center gap-1 text-[#884318] md:justify-end">
              {day && <span className={"whitespace-nowrap rounded-full px-2.5 py-0.5 font-bold "+(marked?"bg-[#a74114] text-white":"bg-[#e8f2f7]")}>{dayLabel(day,marked,f,now)}</span>}
              {f===nextFlight && day!=="next" && <span className="whitespace-nowrap">다음 항공편</span>}
              {status && (f!==nextFlight || status!=="운항 예정") && <span className="whitespace-nowrap">{f===nextFlight && "· "}{status}</span>}
            </span>
            <span className="shrink-0 whitespace-nowrap font-bold text-[#174f6e]">{open?"상세 접기 ⌃":"상세 보기 ⌄"}</span>
          </span>
        </button>
        <OfficialStatus flight={f} demo={demo} brief={!full}/>
        <div className={full?undefined:"px-1 pb-2 sm:px-3"}><BookingLinks flight={f} demo={demo} compact={!full} saveJourney={saveJourney}/></div>
        {(editing||open) && <div className="mb-2 flex flex-wrap items-center gap-3 border-t border-dashed border-[#dbe7ee] px-2 pt-1 text-sm font-bold">
          <button disabled={busy} className="rounded-lg bg-[#edf6fa] px-3 py-2 text-[#174f6e] disabled:opacity-50" onClick={()=>editFlight(segments[i])}>{f.number} 수정</button>
          {segments.length>1 && <button disabled={busy} className="px-2 py-2 text-[#884318] disabled:opacity-50" onClick={()=>remove(id)}>{f.number} 구간 빼기</button>}
        </div>}
        {open && <div className="pb-4">
          <div className="my-3 grid items-start gap-3 lg:grid-cols-[1.2fr_1fr]">
            <CheckInPanel segments={[segments[i]]} offset={i} className="rounded-2xl border border-[#dfebf1] bg-white p-4"/>
            <div className="grid min-w-0 gap-3">
              <dl className="grid gap-2 sm:grid-cols-2">
                <AirportTime label="출발 예정 · 현지 시각" airport={f.departure}/>
                <AirportTime label="도착 예정 · 현지 시각" airport={f.arrival}/>
              </dl>
              <FlightMap departure={f.departure} arrival={f.arrival}/>
            </div>
          </div>
        </div>}
        </div>
      </li>;
    })}
  </ol>;
}

export default function Page() {
  const [saved,setSaved] = useState<LocalTrip[]>([]);
  const [opened,setOpened] = useState<SavedTrip|null>(null);
  const [linkError,setLinkError] = useState("");
  const [demo, setDemo] = useState(false);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [view,setView] = useState("내 일정");
  const [drafts,setDrafts]=useState<Row[]>([blank(0)]);
  const [adding, setAdding] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const flight = segments[0]?.flight;
  const hasFlights = segments.length > 0;
  const compared = useBaggage(segments, view==="수하물 비교");
  const clock=useTravelClock();
  const [simulate,setSimulate]=useState(false);
  const exampleFlight=segments[Math.max(1,segments.length-2)]?.flight;
  const travelTime=demo && exampleFlight ? departureInstant(exampleFlight.departure)-3*3600000 : NaN;
  const simulated=simulate && Number.isFinite(travelTime);
  const now=simulated?travelTime:clock;
  const [scenario,setScenario]=useState("");
  const sample=demo?nextDeparture([{legs:segments,demo}],now).next?.flight:undefined;
  const visible=scenario && sample ? segments.map(l=>l.flight===sample?{...l,flight:simulateUpdate(sample,scenario)}:l):segments;
  const current=nextDeparture([{legs:visible,demo}],now);
  const days=tripDays(visible.map(s=>s.flight),now,current.next?.flight);
  const personal=saved.filter(t=>!t.demo);
  const home=nextDeparture(personal.length?personal:saved,clock);
  const homeTrip=personal.length ? home.next?.journey??personal.find(t=>t.legs.some(l=>refreshable(l.flight,clock))) : undefined;
  const [local,setLocal]=useState<LocalTrip>();
  const [name,setName]=useState("");
  const [editing,setEditing]=useState(false);
  const editor = useRef<HTMLDivElement>(null);
  const [replacing,setReplacing]=useState("");
  const [notice,setNotice]=useState("");
  const dirty=!!local && (name.trim()!==local.name || JSON.stringify(segments)!==JSON.stringify(local.legs));
  const tripLabel=(demo?"예시 여행":"내 여행")+(name.trim()?" · "+name.trim():"")+" · 항공편 "+segments.length+"개";
  const blocked=!!replacing || (adding&&!drafts.some(r=>r.retry));

  useEffect(() => {
    const row=simulated && document.querySelector<HTMLElement>("[data-travel-focus]");
    if (row) {
      row.scrollIntoView({block:"center"});
      row.querySelector("button")?.focus({preventScroll:true});
      return;
    }
    window.scrollTo(0,0);
    if (hasFlights) heading.current?.focus({preventScroll:true});
  },[hasFlights,simulated]);

  useEffect(()=>{
    if (adding && view==="내 일정") editor.current?.scrollIntoView({block:"start"});
  },[adding,view]);

  function showTrip(trip:SavedTrip,record?:LocalTrip,edit=false) {
    setScenario("");setSimulate(false);
    const legs=ordered(trip.legs);
    const sorted={...trip,legs,comparison:[trip.comparison[0],...legs.map(l=>trip.comparison[trip.legs.indexOf(l)+1])]};
    setOpened(sorted);
    setLocal(record?{...record,...sorted}:undefined);
    setName(record?.name??"");
    setEditing(edit);
    setReplacing("");
    setNotice("");
    setDrafts([blank(0)]);
    setDemo(trip.demo);
    setSegments(legs);
    setLinkError("");
    setAdding(false);
    setView("내 일정");
    window.scrollTo(0,0);
  }

  useEffect(()=>{
    let revision=0;
    function refresh() {
      try {const list=savedTrips();setSaved(list);return list;}
      catch {setSaved([]);return [];}
    }
    const restore=async()=>{
      window.scrollTo(0,0);
      const request=++revision;
      setSimulate(false);
      const list=refresh();
      const hash=window.location.hash;
      const edit=hash.startsWith(editPrefix);
      if (edit || hash.startsWith(localPrefix)) {
        const id=hash.slice((edit?editPrefix:localPrefix).length);
        const trip=list.find(t=>t.localId===id);
        if (!trip) {
          clearTrip();
          setLinkError("이 브라우저에서 여행을 찾지 못했어요. 다른 기기에서는 ‘링크 복사’로 만든 주소를 사용하세요.");
        } else showTrip(trip,trip,edit);
        return;
      }
      if (!hash.startsWith(prefix)) {clearTrip();return;}
      try {
        const trip=await openToken(hash.slice(prefix.length));
        if (request!==revision || hash!==window.location.hash) return;
        showTrip(trip,list.find(t=>t.token===trip.token));
      } catch {
        if(request!==revision || hash!==window.location.hash) return;
        clearTrip();
        setLinkError("공유 링크를 읽을 수 없어요. 최신 브라우저에서 전체 링크를 다시 열어 주세요.");
      }
    };
    function sync(event:StorageEvent) {
      if (event.key===storageKey || !event.key) refresh();
    }
    restore();
    window.addEventListener("storage",sync);
    window.addEventListener("hashchange",restore);
    return ()=>{revision++;window.removeEventListener("hashchange",restore);window.removeEventListener("storage",sync);};
  },[]);

  function updateFlight(legs:Segment[],record?:LocalTrip,homeOnly=false) {
    const updated=ordered(legs);
    if (!record) {setSegments(updated);return;}
    try {
      const list=remember(snapshot(updated,false),record,record.name);
      setSaved(list);
      if (!homeOnly) {
        setLocal(list[0]);setOpened(list[0]);setSegments(list[0].legs);
        window.history.replaceState(null,"",localPrefix+record.localId);
      }
    } catch(error) {
      throw new Error(error instanceof StaleTrip?"다른 탭에서 여행이 바뀌었어요. 홈에서 다시 열어 주세요.":"변경 내용을 저장할 수 없어요.");
    }
  }
  function save() {
    const list=remember(snapshot(segments,demo),local,name);
    const trip=list[0];
    setSaved(list);
    setSegments(trip.legs);
    setOpened(trip);
    setLocal(trip);
    setName(trip.name);
    setEditing(false);
    setNotice(local?"저장한 여행을 수정했어요. 홈에도 변경된 일정이 반영됐어요.":"이 브라우저에 여행을 저장했어요.");
    window.history.replaceState(null,"",localPrefix+trip.localId);
  }
  function saveChanges() {
    try {save();}
    catch (error) {
      setNotice(error instanceof StaleTrip?"다른 탭에서 이 여행을 수정하거나 삭제했어요. 홈에서 최신 일정을 확인하세요.":"저장하지 못했어요. 브라우저 저장 공간과 항공편 정보를 확인하세요.");
    }
  }

  function beginEdit() {
    setScenario("");
    setEditing(true);setView("내 일정");setNotice("");
  }
  function cancelEdit() {
    if (local) {
      showTrip(local,local);
      window.history.replaceState(null,"",localPrefix+local.localId);
    } else {setEditing(false);setName("");cancelAdding();}
  }
  function editFlight(s:Segment) {
    const f=s.flight;
    const start=f.departure.scheduledLocal, end=f.arrival.scheduledLocal;
    setEditing(true);
    setReplacing(s.id);
    setDrafts([{key:0,found:f,number:f.number,date:f.departureDate,fare:s.fare,manual:demo||f.status==="Manual",
      details:{from:f.departure.code,to:f.arrival.code,start:start?.slice(11,16),
        endDay:end?.slice(0,10),end:end?.slice(11,16),airline:f.airline??"",
        offset:start?.match(/[+-]\d\d:\d\d$/)?.[0]}}]);
    setAdding(true);
    setNotice("");
  }

  function addFlight(found:Segment[],remaining:Row[]) {
    setSegments(old=>ordered([...old.filter(s=>s.id!==replacing),...found]));
    setDrafts(remaining.length?remaining:[blank(0)]);
    setAdding(remaining.length>0);
    setReplacing("");
    setNotice("");
    setView("내 일정");
  }

  function cancelAdding() {
    setReplacing("");
    setDrafts([blank(0)]);
    setAdding(false);
  }

  function reset() {
    if ((dirty||replacing) && !window.confirm("저장하지 않은 변경사항이 있어요. 변경을 취소하고 홈으로 갈까요?")) return;
    if (window.location.hash) window.history.replaceState(null,"",location.pathname+location.search);
    clearTrip();
  }

  function clearTrip() {
    setScenario("");
    cancelAdding();
    setLocal(undefined);
    setName("");
    setNotice("");
    setEditing(false);
    setSimulate(false);
    setOpened(null);
    setLinkError("");
    setView("내 일정");
    setDemo(false);
    setSegments([]);
  }

  function removeSegment(id: string) {
    setNotice("");
    setSegments(old=>old.filter(s=>s.id!==id));
  }

  return <>
    <header className="border-b border-[#e2eaed]">
      <div className="shell flex min-h-16 items-center justify-between gap-3 sm:min-h-[76px]">
        <button className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight sm:text-2xl" type="button" onClick={reset}>
          <span className="grid size-9 place-items-center rounded-[11px] bg-[#103b53] text-white" aria-hidden="true">↗</span>
          <span>OnePass <span className="text-[#a74114]">Check</span></span>
        </button>
        {saved.length && flight ? <button className="text-sm font-bold text-[#36566b] underline" onClick={reset}>저장한 여정 {saved.length}개</button> : <span className="hidden text-sm text-[#3b5969] sm:block">내 여행, 한눈에</span>}
      </div>
    </header>
    {!flight ? <main className="shell py-4 sm:py-8">
      {linkError && <p role="alert" className="mb-3 rounded-xl bg-[#fff2e7] p-4 text-[#883c13]">{linkError}</p>}
      {!!clock && personal.map(t=><Alerts key={t.localId} legs={t.legs.filter(l=>refreshable(l.flight,clock))} href={localPrefix+t.localId}/>)}
      {!!clock && home.next && <Upcoming next={home.next} now={clock} uncertain={home.uncertain} href={localPrefix+home.next.journey.localId}/>}
      {homeTrip && <FlightUpdates key={homeTrip.localId} legs={homeTrip.legs} next={home.next?.flight} now={clock} onUpdate={legs=>updateFlight(legs,homeTrip,true)}/>}
      {!!clock && !home.next && home.uncertain && <p className="mb-3 text-[#884318]">출발 시각을 확인할 수 없는 항공편이 있어요. 저장한 여정을 확인하세요.</p>}
      <Library saved={saved} onSaved={setSaved}/>
      <section className="sky flex min-h-[515px] flex-col justify-between gap-12 rounded-[28px] px-5 py-8 text-white sm:min-h-[590px] sm:p-[clamp(2rem,5vw,4.5rem)]">
        <div>
          <h1 className="my-4 text-[clamp(1.3rem,6.6vw,4.1rem)] leading-[1.16] font-extrabold tracking-[-.085em]">흩어진 항공권을 한곳에,<br />여행은 더 가볍게.</h1>
          <p className="max-w-md text-base text-[#eff6ff] sm:text-lg">어디서 예약했든 내 항공 일정을 한눈에.<br />체크인 시간과 수하물 규정까지 확인하세요.</p>
        </div>
        <div className="w-full max-w-[860px] text-[#112d42]">
          <h2 className="inline-block rounded-t-xl bg-white px-5 py-2.5 text-base font-bold">새 여행 등록</h2>
          <FlightSearch onFound={addFlight} existing={segments} rows={drafts} setRows={setDrafts} placeholder="예: KE901" />
        </div>
      </section>
      <section className="mt-5 flex flex-wrap items-center gap-3 px-1 sm:gap-5">
        <div className="mr-auto">
          <h2 className="text-lg font-bold">예시 여행 체험하기</h2>
          <p className="text-sm text-[#507082]">항공권 없이도 예시 일정과 수하물 비교를 둘러보세요.</p>
        </div>
        {examples.map(({name,route,legs}) => <button key={name} onClick={() => {
          setEditing(false);
          setDemo(true);
          setSegments(ordered(legs.map(leg => ({...leg,id:flightId(leg.flight)}))));
        }} className="flex grow items-center gap-3 rounded-2xl border border-[#dbe7ee] bg-white px-5 py-4 text-left hover:border-[#dd742f] hover:shadow-sm">
          <span className="font-bold text-[#a74114]">{name}</span>
          <span className="text-sm text-[#36566b]">{route}</span>
        </button>)}
      </section>
      <details className="mt-5 rounded-xl border border-[#dbe7ee] bg-white px-5 py-3 text-sm leading-7 text-[#36566b]">
        <summary className="cursor-pointer font-bold">수하물 비교 지원 항공사와 노선 확인하기</summary>
        <p>비엣젯항공·베트남항공 한국–베트남 · 싱가포르항공 한국–싱가포르 · 피치항공 한국–일본 직항</p>
        <p>이지젯 프라하–게트윅 · 라이언에어 스탠스테드–포르투 및 프라하–스탠스테드 · TAP과 LOT 일부 노선 일반석</p>
        <p>대한항공·제주항공·이스타항공·에어로케이 국내·국제선 · 에어프레미아 국제선 · 에어프랑스 파리 샤를드골–리스본 일반석</p>
        <p><a className="underline" href={ljSource} target="_blank" rel="noreferrer">진에어</a> 국내선 및 일부 국제선 일반석(참고값) · <a className="underline" href={twSource} target="_blank" rel="noreferrer">트리니티항공(구 티웨이)</a> 국내선 및 주요 국제선 TW</p>
      </details>
    </main> : <main className="shell py-4 sm:py-7">
      <h1 className="sr-only" tabIndex={-1} ref={heading}>{tripLabel}</h1>
      {demo && sample && !editing && <label className="mb-3 flex flex-wrap items-center gap-2 text-sm font-bold text-[#174f6e]">
        {sample.number} 운항 변경 체험
        <select className="rounded-lg border border-[#b4d0de] bg-white p-2" value={scenario} onChange={e=>setScenario(e.target.value)}>
          <option value="">정상 운항</option><option value="delay">1시간 지연</option><option value="cancel">결항</option>
        </select>
        <span className="font-normal">가상 상황은 저장·공유되지 않아요.</span>
      </label>}
      <Alerts legs={visible} demo={demo}/>
      {current.next ? <Upcoming next={current.next} now={now} uncertain={current.uncertain} simulated={simulated}/> :
        <p className="mb-3 rounded-2xl bg-[#e9f2f7] p-4 font-bold">{current.uncertain?"출발 시각이 불분명해 다음 항공편을 정할 수 없어요.":"예정 시각 기준으로 남은 항공편이 없어요."}</p>}
      {!demo && <FlightUpdates key={"updates-"+(local?.localId??"draft")} legs={segments} now={clock} next={current.next?.flight} locked={editing||adding||dirty} onUpdate={legs=>updateFlight(legs,local)}/>}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-[#36566b]">
        <p className="break-all"><b>{tripLabel}</b> · {itineraryDates(segments)}</p>
        <div className="flex flex-wrap gap-4 font-bold">
          {!editing && <button className="rounded-lg border border-[#a7c1d1] bg-white px-3 py-2" onClick={beginEdit}>여행 수정</button>}
          {Number.isFinite(travelTime) && <button className="rounded-lg border border-[#a7c1d1] bg-white px-3 py-2" aria-pressed={simulated} onClick={()=>{setScenario("");if(!simulated)setView("내 일정");setSimulate(!simulated)}}>{simulated?"현재 시각으로 돌아가기":"여행 중 체험하기"}</button>}
          <button className="underline underline-offset-4" onClick={reset}>{demo?"예시 종료":"여행 홈으로"}</button>
        </div>
      </div>
      {(editing||dirty) && <div className="mb-3 flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-[#b4d0de] bg-white p-4">
        <label className="grid min-w-0 grow gap-1 text-sm font-bold">여행 이름 (선택)
          <input className="min-w-0 rounded-lg border border-[#bad0dc] px-3 py-2 text-base font-normal" value={name} maxLength={50}
            placeholder="예: 유럽 한 달 여행" onChange={e=>{setName(e.target.value);setNotice("");}}/>
        </label>
        <div className="flex items-center gap-4 text-sm font-bold">
          {local && <button onClick={cancelEdit}>변경 취소</button>}
          <button className="rounded-xl bg-[#103b53] px-4 py-3 text-white disabled:opacity-50" disabled={blocked} onClick={saveChanges}>{local?"변경사항 저장":"여정 저장"}</button>
        </div>
        <p className="w-full text-sm text-[#36566b]">{blocked?"아래에서 구간을 적용하거나 취소한 뒤 저장하세요.":local?"저장하면 이 여행의 이전 일정이 바뀌어요. 다른 여행과 이미 공유한 링크는 그대로예요.":"아래에서 구간을 수정하고 여정을 저장하세요."}</p>
      </div>}
      {notice && <p role="status" className="mb-3 rounded-xl bg-[#edf6fa] p-3 text-sm font-bold text-[#174f6e]">{notice}</p>}
      <section key={local?.localId??opened?.savedAt??"current"} aria-label="내 여행" className="relative rounded-2xl border border-[#dfebf1] bg-white p-3 shadow-sm sm:p-5">
        <nav aria-label="결과 보기" className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[#eef5f8] p-1">
          {["내 일정","수하물 비교"].map(name=><button key={name} type="button" aria-pressed={view===name} onClick={()=>setView(name)}
            className="rounded-lg px-1 py-3 text-sm font-bold text-[#36566b] aria-pressed:bg-[#103b53] aria-pressed:text-white sm:text-base">{name}</button>)}
        </nav>
        {demo && <p className="mb-3 text-sm font-bold text-[#884318]">수하물과 체크인은 지원하는 노선만 안내해요.</p>}
        <div hidden={view!=="내 일정"}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dbe7ee] pb-3">
            <h2 className="text-xl font-extrabold">전체 항공 일정</h2>
            <p className="text-sm text-[#476476]">공항별 현지 시각 · +1일은 다음 날 도착</p>
            {(!demo||editing) && !adding && <button className="rounded-xl border border-[#a7c1d1] px-3.5 py-2 font-bold hover:bg-[#eef5f8]" onClick={() => {setDrafts([{...blank(0),manual:demo}]);setAdding(true);setNotice("");}}>＋ 구간 추가</button>}
          </div>
          {adding && <div ref={editor} className="mt-3 rounded-xl border border-[#dbe7ee]">
            {replacing && <p className="px-4 pt-4 text-sm font-bold">항공편 수정 · 적용 전에는 기존 구간이 유지돼요. 편명, 날짜, 공항을 바꾸면 예약 링크를 다시 등록하세요.</p>}
            <FlightSearch replacing={!!replacing} manualOnly={demo} onFound={addFlight} existing={segments.filter(s=>s.id!==replacing)} rows={drafts} setRows={setDrafts} placeholder="예: AF1124" onCancel={cancelAdding} />
          </div>}
          <Schedule now={now} days={days} editing={editing} busy={adding} editFlight={editFlight} saveJourney={local||blocked?undefined:save} nextFlight={current.next?.flight} segments={visible} demo={demo} remove={removeSegment}/>
          {!demo && <p className="mt-2 text-sm text-[#507082]">{segments.some(s=>s.flight.status==="Manual") && "직접 입력한 항공편은 운항 정보가 확인되지 않았어요. "}{segments.some(s=>s.flight.status!=="Manual") && <>실제 운항 정보 반영이 늦어질 수 있어요. 출발 전 항공사에서 다시 확인하세요. · <a className="underline" href="https://aerodatabox.com/">AeroDataBox</a></>}</p>}
        </div>
        <div hidden={view!=="수하물 비교"}>
          <JourneySummary segments={compared} onSeat={adding?undefined:id=>{setView("내 일정");editFlight(segments.find(s=>s.id===id)!);}} />
          <div className="mt-4">
            <BagCheck segments={compared} />
            <ExcessBaggage segments={segments} />
          </div>
        </div>
        <div className="mt-4 border-t border-[#dbe7ee] pt-4">
          {adding && drafts.some(r=>r.retry) && <p className="mb-3 rounded-xl bg-[#fff2e7] px-3 py-2 text-sm text-[#884318]">확인 중인 항공편은 저장·공유에서 제외돼요. ‘내 일정’에서 등록을 마쳐 주세요.</p>}
          {notice && <p className="mb-3 text-sm font-bold text-[#174f6e]">{notice}</p>}
          <TripControls key={segments.map(s=>s.id+s.fare+s.flight.checkedAt).join("|")} legs={segments} demo={demo} onSave={saveChanges} local={!!local} disabled={blocked} opened={opened}/>
        </div>
      </section>
    </main>}
    <footer className="shell pb-6 text-sm text-[#507082]">OnePass Check</footer>
  </>;
}
