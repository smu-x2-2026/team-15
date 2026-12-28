import { useState, useSyncExternalStore, type FormEvent } from "react";
import type { Flight } from "../lib/flight";
import { emptyBooking, officialCheckIn, readBooking, safeAddress, type Booking } from "../lib/booking";
import { flightId, bookingKey } from "./trip-data";

const changeEvent="onepass-booking-change";
function subscribe(refresh:()=>void) {
  window.addEventListener(changeEvent,refresh);
  window.addEventListener("storage",refresh);
  return ()=>{
    window.removeEventListener(changeEvent,refresh);
    window.removeEventListener("storage",refresh);
  };
}
function retrieve(key:string) {
  try {return localStorage.getItem(key);} catch {return null;}
}

const external={target:"_blank",rel:"noopener noreferrer",referrerPolicy:"no-referrer"} as const;
const link="inline-flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-bold text-[#174f6e] underline-offset-4 hover:underline";
const field="min-w-0 rounded-lg border border-[#bad0dc] bg-white px-3 py-2 text-base font-normal text-[#112d42]";
const label="grid min-w-0 gap-1 text-sm font-bold text-[#36566b]";
const domain=(url:string)=>new URL(url).hostname.replace(/^www\./,"");

type Props={flight:Flight;demo:boolean; compact?:boolean; saveJourney?:()=>void};

export function BookingLinks({flight:f,demo,compact,saveJourney}:Props) {
  const key=bookingKey(demo,flightId(f));
  const raw=useSyncExternalStore(subscribe,()=>retrieve(key),()=>null);
  const entry=readBooking(raw);
  const official=officialCheckIn(f);
  const cancelled=/^(canceled|cancelled)$/i.test(f.status??"");
  const hasEntry=!!(entry.site||entry.url||entry.checkIn);
  const [draft,setDraft]=useState<Booking|null>(null);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [confirm,setConfirm]=useState(false);
  const host=entry.url?domain(entry.url):"";
  const name=entry.site||host;
  const scheduleLabel=f.number+" "+f.departureDate;
  const checkIn=official?.href||entry.checkIn;

  function edit(value:Booking|null) {
    setDraft(value);
    setError("");
    setNotice("");
    setConfirm(false);
  }

  function commit(value:Booking|null) {
    try {
      if (value) localStorage.setItem(key,JSON.stringify(value));
      else localStorage.removeItem(key);
    } catch {
      setError("브라우저 저장 공간에 접근할 수 없어요. 이 기기의 저장 설정을 확인하세요.");
      return;
    }
    window.dispatchEvent(new Event(changeEvent));
    edit(null);
    if (!value) {setNotice("이 항공편의 예약 바로가기를 지웠어요.");return;}
    try {
      saveJourney?.();
      setNotice("이 브라우저에 저장했어요.");
    } catch {setNotice("바로가기만 저장됐어요. 아래에서 여정을 별도로 저장하세요.");}
  }

  function submit(event:FormEvent) {
    event.preventDefault();
    if (!draft) return;
    const site=draft.site.trim(), url=safeAddress(draft.url), custom=safeAddress(draft.checkIn);
    if (draft.url.trim()&&!url) {setError("예약 확인 링크에 올바른 HTTPS 주소를 입력하세요.");return;}
    if (draft.checkIn.trim()&&!custom) {setError("체크인 링크에 올바른 HTTPS 주소를 입력하세요.");return;}
    if (!site&&!url&&!custom) {setError("예매처 이름이나 링크를 입력하세요.");return;}
    commit({site,url,checkIn:custom});
  }

  if (compact && !name && (!checkIn || cancelled)) return null;
  return <div className={compact?"min-w-0":"min-w-0 px-1 pb-2 sm:px-3"}>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {entry.url ? <a {...external} href={entry.url} title={host} aria-label={scheduleLabel+" "+name+" 예약 내역 · "+host+" (새 창)"}
        className={link+" max-w-full bg-[#e8f3fa] px-3"}>
        <span className="max-w-[11rem] truncate">{name}</span><span className="shrink-0">예약 내역</span>
      </a> : name && <span className="max-w-[14rem] truncate text-sm font-bold" title={name}>예매처 · {name}</span>}
      {!compact && <button type="button" aria-expanded={!!draft} aria-label={scheduleLabel+(hasEntry?" 예매처 수정":" 예매처 등록")}
        onClick={()=>edit(draft?null:{...entry})} className={link+(hasEntry?" text-[#476476]":"")}>
        {draft?"닫기":hasEntry?"수정":"＋ 예매처 등록"}
      </button>}
      {!cancelled && checkIn && <a {...external} href={checkIn}
        className={link+" max-w-full text-[#984619]"} title={domain(checkIn)}
        aria-label={scheduleLabel+" "+(official?.name??domain(checkIn))+" 체크인"+(official?.guide?" 안내":"")+" (새 창)"}>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m7 12 3 3 7-7"/></svg>
        <span className="truncate">{official?official.name+" 체크인"+(official.guide?" 안내":""):"체크인 · "+domain(checkIn)}</span>
      </a>}
      {!compact && !cancelled && !checkIn && <span className="text-sm text-[#526c7b]">{f.codeshare?"공동운항 · 실제 운항사 확인":"체크인 링크 직접 등록 가능"}</span>}
    </div>
    {!compact && <>
      {entry.url && entry.site && !draft && <p className="truncate text-sm text-[#526c7b]">{host}</p>}
      <p role="status" className="mt-1 text-sm text-[#136151] empty:hidden">{notice}</p>
      {draft && <form onSubmit={submit} noValidate autoComplete="off" className="my-2 grid min-w-0 gap-3 rounded-xl bg-[#eef5f8] p-4">
        <h3 className="font-bold">{f.number} · {f.departure.code} → {f.arrival.code} 예약 정보</h3>
        <div className="grid min-w-0 gap-3 sm:grid-cols-[1fr_2fr]">
          <label className={label}>예매처
            <input className={field} maxLength={60} placeholder="예: 트립닷컴, 항공사 공식 홈페이지" value={draft.site}
              onChange={e=>edit({...draft,site:e.target.value})}/>
          </label>
          <label className={label}>예약 확인 링크
            <input className={field} type="url" inputMode="url" spellCheck={false} autoCapitalize="none" placeholder="예약 상세 페이지의 https:// 주소" value={draft.url}
              onChange={e=>edit({...draft,url:e.target.value})}/>
          </label>
        </div>
        {!official && !cancelled && <label className={label}>실제 운항사 체크인 링크 (선택)
          <input className={field} type="url" inputMode="url" spellCheck={false} autoCapitalize="none" placeholder="https://" value={draft.checkIn}
            onChange={e=>edit({...draft,checkIn:e.target.value})}/>
        </label>}
        <p className="text-sm leading-6 text-[#395766]">예약 내역 페이지 주소를 붙여 넣으세요. 비밀번호나 일회용 로그인 링크는 넣지 마세요. 예매처와 입력한 링크는 이 브라우저에만 저장되고 공유 링크에서는 제외돼요.</p>
        {error && <p role="alert" className="text-sm font-bold text-[#8e3818]">{error}</p>}
        <div className="flex flex-wrap items-center justify-end gap-3 text-sm font-bold">
          {hasEntry && <button type="button" className="mr-auto py-2 text-[#923f1e]" onClick={()=>confirm?commit(null):setConfirm(true)}>{confirm?"한 번 더 눌러 바로가기 삭제":"바로가기 삭제"}</button>}
          <button type="button" className="py-2" onClick={()=>edit(null)}>취소</button>
          <button className="rounded-xl bg-[#103b53] px-4 py-2.5 text-white">{saveJourney?"여정과 함께 저장":"예약 정보 저장"}</button>
        </div>
      </form>}
    </>}
  </div>;
}
