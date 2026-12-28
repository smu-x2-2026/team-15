import { OfficialStatus } from "./official-status";
import { useEffect, useRef, useState } from "react";
import type { Flight } from "../lib/flight";
import { cancelled, checkedLabel, disruption, refreshable, requestUpdate, uncertainCancel } from "../lib/flight-updates";
import type { Leg } from "./trip-data";

export function Alerts({legs,href,demo=false}:{legs:Leg[];href?:string;demo?:boolean}) {
  return <>{legs.map(({id,flight:f})=>cancelled(f)||uncertainCancel(f)?
    <div key={id} role="alert" className="mb-3 rounded-2xl border border-[#f5c69f] bg-[#fff4e7] px-5 py-3 text-sm text-[#823408]">
      <strong>{f.number} · {f.departureDate} · {f.departure.code} → {f.arrival.code} · {disruption(f)}</strong>
      <p>{cancelled(f)?"다음 항공편에서 제외했어요. ":""}항공사 또는 예매처에서 운항 여부와 대체편을 확인하세요.
      {href && <a className="ml-2 font-bold underline" href={href}>일정 열기</a>}</p>
      <OfficialStatus flight={f} demo={demo} notice/>
    </div>:null)}</>;
}

type Props={legs:Leg[];now:number;next?:Flight;locked?:boolean;onUpdate:(legs:Leg[])=>void};
export function FlightUpdates({legs,now,next,locked,onUpdate}:Props) {
  const [choice,select]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const pending=useRef<AbortController|null>(null);
  useEffect(()=>{
    setBusy(false);
    return ()=>{pending.current?.abort();pending.current=null;};
  },[legs,locked]);
  const options=legs.filter(l=>refreshable(l.flight,now));
  const target=options.find(l=>l.id===choice)??options.find(l=>l.flight===next)??options[0];
  if (!now || !target && !message) return null;

  async function refresh(){
    if (!target||locked||pending.current) return;
    const controller=new AbortController();
    pending.current=controller;
    setBusy(true);
    setMessage("");
    try {
      const flight=await requestUpdate(target.flight,controller.signal);
      if (controller.signal.aborted) return;
      const changed=legs.map(l=>l===target?{...l,flight}:l);
      onUpdate(changed);
      setMessage(flight.number+" 조회 완료"+(disruption(flight)?" · "+disruption(flight):""));
    } catch(error) {
      if (!controller.signal.aborted) {
        const cause=error instanceof Error && /[가-힣]/.test(error.message)?error.message:"운항 정보를 갱신하지 못했어요.";
        setMessage(target.flight.number+" · "+cause+" 기존 정보를 유지했어요.");
      }
    } finally {
      if (!controller.signal.aborted) {pending.current=null;setBusy(false);}
    }
  }

  return <div className="mb-3 rounded-2xl border border-[#dbe7ee] bg-white px-4 py-3 text-sm text-[#36566b]">
    {target && <div className="flex flex-wrap items-center gap-2">
      <select aria-label="새로고침할 항공편" disabled={busy} className="min-w-0 max-w-full rounded-lg border border-[#b4d0de] bg-white p-2 font-bold" value={target.id} onChange={e=>{select(e.target.value);setMessage("");}}>
        {options.map(({id,flight:f})=><option key={id} value={id}>{f.number} · {f.departureDate.slice(5)} · {f.departure.code} → {f.arrival.code}</option>)}
      </select>
      <button disabled={busy||locked} className="rounded-xl bg-[#103b53] px-4 py-2.5 font-bold text-white disabled:opacity-50" onClick={refresh}>
        {busy?"조회 중…":"운항 정보 새로고침"}
      </button>
      <span>{locked?"편집을 마친 뒤 조회할 수 있어요.":checkedLabel(target.flight)}</span>
    </div>}
    {target && target.flight!==next && <p className="mt-2">실제 운항 정보 반영이 늦어질 수 있어요. 항공사에서 다시 확인하세요.</p>}
    <p role="status" className="mt-1 font-bold text-[#884318] empty:hidden">{message}</p>
  </div>;
}
