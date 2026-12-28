import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Flight, FlightResponse } from "../lib/flight";
import { airportList, hasZone, manualFlight, suggestedAirline, type Details } from "../lib/manual-flight";
import { flightId, type Leg } from "./trip-data";
import { fareChoices, type Ticket } from "../lib/ticket-parser";
import { importTickets } from "../lib/pdf-tickets";
import { options, seatFor } from "./journey-summary";

export type Row = Ticket & { key:number; imported?:boolean; error?:string; retry?:boolean; manual?:boolean; details?:Details; found?:Flight };
function seatChoices(row:Row) {
  return row.found ? options({...row.found,status:null}) : fareChoices(row.number).map(([id,label])=>({id,label}));
}
export const blank = (key:number):Row => ({key,number:"",date:"",fare:""});

function ManualFields({row,update}:{row:Row;update:(details:Details)=>void}) {
  const d=row.details??{};
  const field="grid min-w-0 gap-1 text-sm font-bold text-[#36566b]";
  const box="w-full min-w-0 rounded-lg border border-[#c6d9e4] bg-white p-2 text-base font-normal text-[#112d42]";
  const list="airports-"+row.key;
  return <div className="mt-3 grid gap-3 rounded-xl bg-[#eef5f8] p-3 sm:grid-cols-2">
    <p className="text-sm text-[#36566b] sm:col-span-2">항공권에 적힌 각 공항의 현지 시각을 입력하세요. 직접 등록한 내용은 항공사 조회 없이 일정에 들어가요.</p>
    <datalist id={list}>{airportList.map(a=><option key={a.code} value={a.code}>{a.name}</option>)}</datalist>
    {(["from","to"] as const).map(k=><label key={k} className={field}>{k==="from"?"출발":"도착"} 공항 코드
      <input list={list} autoComplete="off" className={box} placeholder={k==="from"?"예: ICN":"예: CDG"} maxLength={3} value={d[k]??""}
        onChange={e=>update({[k]:e.target.value.trim().toUpperCase(),...(k==="from"?{offset:""}:{})})} />
    </label>)}
    <label className={field}>출발 시각
      <input className={box} type="time" value={d.start??""} onChange={e=>update({start:e.target.value})}/>
    </label>
    <label className={field}>항공사 (선택)
      <input className={box} value={d.airline??""} placeholder={suggestedAirline(row.number)||"항공사 이름"} maxLength={60} onChange={e=>update({airline:e.target.value})}/>
    </label>
    {d.from?.length===3 && !hasZone(d.from) && <label className={field+" sm:col-span-2"}>출발 공항의 시차 (선택)
      <select className={box} value={d.offset??""} onChange={e=>update({offset:e.target.value})}>
        <option value="">모르면 생략 · 다음 항공편 자동 표시에서 제외</option>
        {Array.from({length:105},(_,i)=>i*15-720).filter(m=>m%60===0||[-570,-210,210,270,330,345,390,525,570,630,765,825].includes(m)).map(m=>{
          const offset=(m<0?"-":"+")+String(Math.floor(Math.abs(m)/60)).padStart(2,"0")+":"+String(Math.abs(m)%60).padStart(2,"0");
          return <option key={m} value={offset}>UTC{offset}</option>;
        })}
      </select>
    </label>}
    <label className={field}>도착일 (생략 시 출발일과 동일)
      <input className={box} type="date" value={d.endDay??""} onChange={e=>update({endDay:e.target.value})}/>
    </label>
    <label className={field}>도착 시각 (선택)
      <input className={box} type="time" value={d.end??""} onChange={e=>update({end:e.target.value})}/>
    </label>
  </div>;
}

export function FlightSearch({onFound,placeholder,onCancel,existing,rows,setRows,replacing=false,manualOnly=false}:{
  replacing?:boolean; manualOnly?:boolean;
  onFound:(legs:Leg[],remaining:Row[])=>void;
  placeholder:string;
  onCancel?:()=>void;
  existing:Leg[];
  rows:Row[];
  setRows:(rows:Row[])=>void;
}) {
  const recovering=rows.some(r=>r.retry);
  const [reading,setReading]=useState(false);
  const [report,setReport]=useState("");
  async function upload(files:File[]) {
    if (!files.length || pending || reading) return;
    if (files.length>10) {setReport("한 번에 PDF를 10개까지 선택하세요.");return;}
    setReading(true);
    setReport("이 기기에서 전자항공권을 읽고 있어요…");
    try {
      const {tickets,notes}=await importTickets(files);
      const merged=rows.filter(r=>r.number.trim()||r.date||r.fare).map(r=>({...r}));
      let added=0, repeated=0;
      const conflict=new Set<number>();
      for (const ticket of tickets) {
        const old=merged.find(r=>r.number.toUpperCase().replace(/\s/g,"")===ticket.number && r.date===ticket.date && ticket.date);
        if(old) {
          repeated++;
          if(old.imported && old.fare && ticket.fare && old.fare!==ticket.fare){
            old.fare="";conflict.add(old.key);
          } else if(!old.fare && !conflict.has(old.key)){
            old.fare=ticket.fare;old.imported=true;
          }
          continue;
        }
        if(merged.length>=64){notes.push("한 번에 64구간까지 등록할 수 있어요.");break;}
        merged.push({key:next.current++,...ticket,imported:true});
        added++;
      }
      if (tickets.length && merged.length) setRows(merged);
      setReport([`PDF ${files.length}개 · ${added}구간 추가`,repeated?`중복 ${repeated}건 제외`:"",
        conflict.size?"같은 항공편의 좌석이 서로 달라요. 좌석을 선택하세요.":"",
        added?"항공권 원본과 비교하고, 빠진 구간이 있으면 추가하세요.":"",...notes].filter(Boolean).join("  "));
    } catch {
      setReport("PDF 읽기 기능을 불러오지 못했어요. 새로고침하거나 직접 입력하세요.");
    } finally {setReading(false);}
  }
  const next = useRef(Math.max(...rows.map(r=>r.key))+1);
  const [pending, setPending] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  function edit(key:number,change:Partial<Row>) {
    // Changing only the seat keeps the flight already found, so it needs no new lookup.
    const seatOnly=Object.keys(change).every(k=>k==="fare");
    setRows(rows.map(r=>r.key===key?{...r,...change,found:seatOnly?r.found:undefined,error:""}:r));
  }

  function search(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit();
  }
  async function submit(only?:number) {
    if (active.current || reading) return;
    const controller=new AbortController();
    active.current=controller;
    setPending(true);
    setReport("");
    const accepted:Leg[]=[];
    const remaining:Row[]=[];
    const seen=new Set(existing.map(s=>s.id));
    const attempted=new Set<string>();
    try {
      for (const draft of rows) {
        if (controller.signal.aborted) return;
        if (only!==undefined && draft.key!==only) {remaining.push(draft);continue;}
        const number=draft.number.toUpperCase().replace(/\s+/g,"");
        const row={...draft,number,retry:true};
        const fail=(error:string)=>remaining.push({...row,error});
        if (!/^(?:[A-Z0-9]{2}|[A-Z]{3})\d{1,4}[A-Z]?$/.test(number) || /^\d+$/.test(number)) {
          fail("항공편명을 확인해 주세요. 예: KE901");continue;
        }
        if (!/^\d{4}-\d\d-\d\d$/.test(row.date) || !Number.isFinite(Date.parse(row.date))) {
          fail("출발일을 입력해 주세요.");continue;
        }
        if (!row.fare && seatChoices(row).length) {
          fail("좌석을 선택해 주세요. 예약 확인서에서 확인할 수 있어요.");continue;
        }
        if (seen.size>=64) {fail("한 여정에는 항공편을 64개까지 등록할 수 있어요.");continue;}
        const key=number+"/"+row.date;
        let result:FlightResponse;
        if (/^(OZ|AAR)\d/.test(number) && row.date>="2026-12-17") {
          fail("대한항공 통합으로 2026년 12월 17일 출발편부터 예약 확인서에 표시된 새 KE 편명을 입력해 주세요.");continue;
        }
        if (row.found) {
          result={flight:row.found};
        } else if (row.manual) {
          result=manualFlight(number,row.date,row.details??{});
        } else {
          if (attempted.has(key) || [...existing,...accepted].some(s=>s.flight.number===number && s.flight.departureDate===row.date)) {
            fail("같은 날짜와 편명이 있어요. 다른 구간이라면 직접 입력하세요.");continue;
          }
          attempted.add(key);
          try {
            const query=new URLSearchParams({number,date:row.date});
            const response=await fetch("/api/flight?"+query,{signal:controller.signal});
            result=await response.json();
            if (!response.ok && !("error" in result)) throw new Error();
          } catch {
            fail("항공편을 조회하지 못했어요. 다시 시도하거나 직접 입력하세요.");continue;
          }
        }
        if ("error" in result) {fail(result.error);continue;}
        const flight=result.flight;
        const id=flightId(flight);
        if (seen.has(id)) {fail("이미 등록한 항공편이에요. 중복된 줄은 빼도 돼요.");continue;}
        const fare=seatFor(flight,row.fare);
        if (fare===null) {
          remaining.push({...row,found:flight,fare:"",error:"이 노선에 맞는 좌석을 다시 선택해 주세요."});continue;
        }
        seen.add(id);
        accepted.push({id,flight,fare});
      }
      if (controller.signal.aborted) return;
      if (accepted.length) onFound(accepted,remaining);
      else setRows(remaining);
    } finally {
      active.current=null;
      if (!controller.signal.aborted) setPending(false);
    }
  }
  return <form noValidate onSubmit={search} aria-busy={pending||reading} className="grid gap-3 rounded-[0_16px_16px_16px] bg-white p-4 sm:p-5">
    {recovering && !replacing && <div role="status" className="rounded-xl bg-[#fff2e7] px-4 py-3 text-[#863711]">
      <h3 className="font-bold">{existing.length>0?"일정에 "+existing.length+"개 등록 · ":""}확인 필요 {rows.filter(r=>r.retry).length}개</h3>
      <p className="mt-1 text-sm">아래 항공편만 수정해 다시 조회하거나 직접 입력하세요. 등록한 항공편만 저장·공유돼요.</p>
    </div>}
    {!recovering && !replacing && !manualOnly && <div className="flex flex-wrap items-center gap-3 border-b border-[#dbe7ee] pb-3">
      <label className="relative flex cursor-pointer items-center gap-2 rounded-xl border border-[#96b7c9] bg-[#f2f8fc] px-4 py-2.5 text-sm font-bold text-[#174860] hover:border-[#174860] focus-within:ring-2">
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5"/></svg>
        {reading?"PDF 읽는 중…":"전자항공권 PDF 불러오기"}
        <input className="absolute inset-0 h-full w-full cursor-pointer opacity-0" type="file" multiple accept=".pdf,application/pdf" disabled={reading||pending}
          onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value="";void upload(files)}}/>
      </label>
      <div className="text-sm leading-5 text-[#476476]">
        <p>여러 파일 선택 가능 · 텍스트 PDF만 지원</p>
        <p>이 기기에서 읽고, 조회 시 편명과 출발일만 전송해요.</p>
      </div>
    </div>}
    <p role="status" className="rounded-xl bg-[#eef6fa] p-3 text-sm leading-6 text-[#244c63] empty:hidden">{report}</p>
    {rows.map((row,i) => <fieldset disabled={pending||reading} key={row.key} className="min-w-0 border-b border-[#e1ebf0] pb-2">
      <legend className="sr-only">{i+1}번째 항공편</legend>
      <div className="grid items-center gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
        <label className="grid min-w-0 gap-1 rounded-xl border border-[#dbe7ee] bg-[#eff5f8] px-3 py-2 text-sm font-bold text-[#36566b]">
          {rows.length > 1 && (i+1)+"구간 · "}항공편명
          <input autoFocus={!recovering && !row.imported && (!!onCancel || row.key > 0)} className="min-w-0 py-1 text-base uppercase text-[#112d42]" placeholder={i ? "예: AF1124" : placeholder} value={row.number} onChange={e => edit(row.key,{number:e.target.value,fare:"",details:{...row.details,airline:""}})} maxLength={12} autoComplete="off" required />
        </label>
        <label className="grid min-w-0 gap-1 rounded-xl border border-[#dbe7ee] bg-[#eff5f8] px-3 py-2 text-sm font-bold text-[#36566b]">
          출발일
          <input className="min-w-0 w-full py-1 text-base text-[#112d42]" type="date" value={row.date} onChange={e => edit(row.key,{date:e.target.value})} required />
        </label>
        <label className="grid min-w-0 gap-1 rounded-xl border border-[#dbe7ee] bg-[#eff5f8] px-3 py-2 text-sm font-bold text-[#36566b]">
          좌석
          <select className="min-w-0 w-full bg-transparent py-1 text-base text-[#112d42]" value={row.fare} disabled={!seatChoices(row).length}
            aria-label={`${i+1}구간 좌석`} onChange={e => edit(row.key,{fare:e.target.value})}>
            <option value="">{seatChoices(row).length?"좌석을 선택하세요":row.number.trim().length<2?"편명을 먼저 입력하세요":"좌석 구분 없음"}</option>
            {seatChoices(row).map(({id,label})=><option key={id} value={id}>{label}</option>)}
            {seatChoices(row).length>0 && <option value="other">다른 좌석 · 잘 모르겠어요</option>}
          </select>
        </label>
        {rows.length > 1 && <button type="button" aria-label={(i+1)+"구간 빼기"} className="justify-self-end p-2 text-sm text-[#8e421e]" onClick={() => setRows(rows.filter(r => r !== row))}>빼기</button>}
      </div>
      {row.imported && <p className="mt-2 text-sm text-[#884318]">{!row.date?"출발일을 입력하세요.":!row.fare && seatChoices(row).length?"PDF에서 좌석을 읽지 못했어요. 직접 선택하세요.":"PDF에서 가져온 구간 · 조회 전 확인"}</p>}
      {row.manual && <ManualFields row={row} update={change=>edit(row.key,{details:{...row.details,...change}})}/>}
      {row.error && <p role="alert" className="mt-2 rounded-lg bg-[#fff0e6] p-2 text-sm text-[#863711]">{row.error}</p>}
      <div className="mt-1 flex flex-wrap items-center justify-end gap-3">
        {!manualOnly && <button type="button" className="py-2 text-sm font-bold text-[#174f6e] underline underline-offset-4" onClick={()=>edit(row.key,{manual:!row.manual})}>
          {row.manual?"항공편 조회로 돌아가기":"직접 입력"}
        </button>}
        {recovering && rows.length>1 &&
          <button type="button" onClick={()=>void submit(row.key)} className="rounded-lg border border-[#aac2ce] px-3 py-2 text-sm font-bold text-[#174f6e]">
            {row.manual?"이 항공편만 등록":"이 항공편만 다시 조회"}
          </button>}
      </div>
    </fieldset>)}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        {onCancel && <button type="button" disabled={pending||reading} className="mr-4 py-1 text-sm underline" onClick={onCancel}>{replacing?"수정 취소":recovering?"남은 항공편 제외":"추가 취소"}</button>}
        {!recovering && !replacing && !manualOnly && rows.length<64 && <button type="button" disabled={pending||reading} className="mb-1 py-1 font-bold text-[#134f70] hover:underline" onClick={() => setRows([...rows,blank(next.current++)])}>＋ 항공편 추가</button>}
        <p className="text-sm text-[#507082]">출발 공항의 현지 날짜를 입력하세요.</p>
      </div>
      <button className="min-h-12 w-full rounded-xl bg-[#103b53] px-6 font-bold text-white hover:bg-[#174f6e] disabled:opacity-60 sm:w-auto" disabled={pending||reading}>{pending ? "등록 중…" : replacing ? (rows[0].manual||rows[0].found?"수정 적용":"조회 후 수정 적용") : rows.every(r=>r.manual) ? "직접 등록하기" : rows.some(r=>r.manual) ? "조회 및 등록하기" : recovering && rows.every(r=>r.found) ? "등록하기" : recovering ? (rows.length===1?"다시 조회":"남은 항공편 다시 조회") : onCancel ? "구간 추가하기" : "내 여행 일정 보기"}</button>
    </div>
  </form>;
}
