"use client";
import { useState, type ReactNode, useEffect, useRef } from "react";
import { comparison, prefix, editPrefix, localPrefix, forget, StaleTrip, type LocalTrip, snapshot, shareToken, type Leg, type SavedTrip } from "./trip-data";

function when(timestamp:number) {
  return new Date(timestamp).toLocaleString("ko-KR",{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
}

export function Library({saved,onSaved}:{saved:LocalTrip[];onSaved:(trips:LocalTrip[])=>void}) {
  const [confirm,setConfirm]=useState<LocalTrip|null>(null);
  const [message,setMessage]=useState("");
  function remove(t:LocalTrip) {
    try {
      onSaved(forget(t));
      setConfirm(null);
      setMessage("이 브라우저에서 여행을 삭제했어요. 항공사 예약은 그대로예요.");
    } catch (error) {
      setMessage(error instanceof StaleTrip?"다른 탭에서 변경된 여행이에요. 목록을 새로고침하세요.":"삭제하지 못했어요. 브라우저 저장 설정을 확인하세요.");
    }
  }
  return <>
    {!!saved.length && <details className="mb-4 rounded-2xl bg-soft px-5 py-3.5" onToggle={e=>{if(!e.currentTarget.open)setConfirm(null)}}>
      <summary className="flex cursor-pointer items-center gap-2 font-medium">저장한 여행 관리 · {saved.length}개 <span className="mr-auto text-sm font-normal text-sub">이 브라우저</span><i className="chev"/></summary>
      <div className="mt-3 grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {saved.map(t=>{
          const first=t.legs[0].flight;
          const title=t.name || first.departure.code+" → "+first.arrival.code+(t.legs.length>1?" 외 "+(t.legs.length-1)+"편":"");
          return <article key={t.localId} className="grid min-w-0 gap-2 rounded-2xl bg-white p-4">
            <a href={localPrefix+t.localId} className="grid gap-1 hover:underline">
              <strong className="break-all">{t.demo && <span className="text-warn">예시 · </span>}{title}</strong>
              <span className="text-sm">{first.departureDate} 출발 · 항공편 {t.legs.length}개</span>
              <span className="text-sm text-sub">{t.legs.map(({flight:f})=>f.number).join(" · ")}</span>
              <span className="text-sm text-sub">{when(t.savedAt)} 저장</span>
            </a>
            {confirm?.localId===t.localId ?
              <div className="rounded-xl bg-warm p-3 text-sm text-warn">
                <p className="font-bold">이 여행을 삭제할까요?</p>
                <p className="mt-1">이 여행과 여기서만 쓰는 예약 바로가기가 이 브라우저에서 지워져요. 실제 예약과 이미 공유한 링크는 그대로예요.</p>
                <div className="mt-2 flex justify-end gap-3 font-bold">
                  <button onClick={()=>setConfirm(null)}>취소</button>
                  <button onClick={()=>remove(confirm)} className="rounded-lg bg-[#953810] px-3 py-2 text-white">삭제 확정</button>
                </div>
              </div> :
              <div className="flex items-center gap-4 border-t border-line pt-2 text-sm font-bold">
                <a className="rounded-lg bg-navy px-3 py-2 text-white" href={localPrefix+t.localId}>일정 보기</a>
                <a className="py-2 text-navy" href={editPrefix+t.localId}>여행 수정</a>
                <button className="ml-auto py-2 text-warn" onClick={()=>{setMessage("");setConfirm(t)}}>삭제</button>
              </div>}
          </article>;
        })}
      </div>
    </details>}
    <p role="status" className="mb-3 rounded-xl bg-sky p-3 text-sm text-sub empty:hidden">{message}</p>
  </>;
}

const button="inline-flex min-h-11 grow items-center justify-center rounded-xl px-4 text-[15px] font-medium whitespace-nowrap disabled:opacity-50 sm:grow-0 sm:px-5 ";
export const softButton=button+"bg-soft hover:bg-sky";
const darkButton=button+"bg-navy text-white hover:bg-navy-dark";

// When and how the open trip was saved, and whether the rules have changed since.
export function SavedNote({opened,legs,local}:{opened:SavedTrip;legs:Leg[];local:boolean}) {
  const changed=JSON.stringify(opened.legs)!==JSON.stringify(legs);
  const different=!changed && JSON.stringify(comparison(legs))!==JSON.stringify(opened.comparison);
  return <div className="mt-3 text-sm text-sub">
    {when(opened.savedAt)} 기준 · {local?"이 브라우저에 저장한 여행이에요.":"공유받은 일정이에요."} 시각과 상태는 조회하거나 직접 입력한 당시의 정보예요.
    {changed && " 변경한 내용을 저장해 주세요. 기존 공유 링크는 바뀌지 않아요."}
    {different && <details className="mt-2 rounded-xl bg-warm px-4 py-3 text-warn">
      <summary className="flex cursor-pointer items-center justify-between gap-3 font-medium">저장 당시와 현재 규정이 달라요. 저장된 비교 내용 보기<i className="chev"/></summary>
      {opened.comparison.map((line,i)=><p className="mt-1" key={i}>{i?legs[i-1].flight.number:"공통"} · {line}</p>)}
      <p>아래는 현재 사이트 기준입니다.</p>
    </details>}
  </div>;
}

// Sits below the itinerary. Without onSave the edit panel holds the save button.
export function TripControls({edit,legs,demo,onSave,local,disabled}:{edit?:ReactNode;legs:Leg[];demo:boolean;onSave?:()=>void;local:boolean;disabled:boolean}) {
  const [message,setMessage]=useState("");
  const [url,setUrl]=useState("");
  const result=useRef<HTMLDivElement>(null);
  // The page ends here, so the answer could open below the screen.
  useEffect(()=>{if (message) result.current?.scrollIntoView({block:"nearest"});},[message]);
  async function take() {
    setUrl("");
    setMessage("");
    let trip:SavedTrip;
    try { trip=snapshot(legs,demo); }
    catch {setMessage("저장할 수 없는 여정이에요. 구간 수와 항공편 정보를 확인해 주세요.");return}
    const link=window.location.origin+"/"+prefix+await shareToken(trip.token);
    setUrl(link);
    try {
      await navigator.clipboard.writeText(link);
      setMessage("링크를 복사했어요. 받는 분은 일정과 수하물 비교를 볼 수 있어요.");
    } catch { setMessage("아래 링크를 누르면 전체가 선택돼요. 복사해서 공유하세요."); }
  }
  return <section aria-label="여정 저장과 공유" className="mt-8">
    <div className="flex gap-2 sm:justify-end">
      {edit}
      <button type="button" onClick={take} className={softButton}>링크 복사</button>
      {onSave && <button type="button" onClick={onSave} disabled={disabled} className={darkButton}>{local?"변경사항 저장":"여정 저장"}</button>}
    </div>
    <div ref={result} className={message||url?"scroll-mb-4 mt-3 rounded-xl bg-sky px-4 py-3 text-sm":""}>
      <p role="status" className="font-medium text-navy">{message}</p>
      {url && <p className="mt-0.5 text-sub">링크를 만들 때의 일정과 운임만 공유해요. 여행 이름과 예매처, 개인 링크는 제외돼요.</p>}
      {url && <input aria-label="공유 링크" readOnly value={url} onFocus={e=>e.target.select()} onClick={e=>e.currentTarget.select()} className="mt-2 w-full rounded-lg bg-white p-2 text-sm"/>}
    </div>
  </section>;
}
