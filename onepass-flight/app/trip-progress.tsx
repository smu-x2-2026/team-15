import { useEffect, useRef, useState } from "react";
import type { Progress } from "../lib/trip-day";
import { Plane } from "./flight-path";

const korean=(day:string)=>`${+day.slice(5,7)}월 ${+day.slice(8,10)}일`;

// One solid line for the whole trip, filled up to the current moment.
export function TripProgress({progress,left,from,to}:{progress:Progress;left?:string;from:string;to:string}) {
  const {phase,day,total,today,at}=progress;
  const box=useRef<HTMLElement>(null);
  const [seen,setSeen]=useState(false);
  const [shown,setShown]=useState(0);
  useEffect(()=>{
    const watch=new IntersectionObserver(([entry])=>setSeen(entry.isIntersecting),{threshold:.5});
    watch.observe(box.current!);
    return ()=>watch.disconnect();
  },[]);
  // Move only while the line stays on screen. The short wait skips a page that is about to scroll away.
  useEffect(()=>{
    if (!seen) return;
    const timer=window.setTimeout(()=>setShown(at),300);
    return ()=>window.clearTimeout(timer);
  },[seen,at]);
  const place={left:`calc(17px + ${shown} * (100% - 34px))`};
  return <section ref={box} aria-label="여행 진행도" className="mb-4 rounded-3xl bg-soft px-5 py-5 sm:px-8">
    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
      <h2 className="text-lg font-bold sm:text-xl">{phase==="before"?left?"출발까지 "+left:"여행 전":phase==="after"?"여행 완료":phase==="check"?"마지막 항공편 결항":total===1?"오늘 여행":`${total}일 중 ${day}일째`}</h2>
      <p className="text-sm text-sub">{phase==="before"?`총 ${total}일 여행`:phase==="after"?`${total}일 여행을 마쳤어요`:phase==="check"?"일정을 다시 확인하세요":`오늘 ${korean(today)}`}</p>
    </div>
    <div aria-hidden="true" className="relative my-2.5 h-[34px]">
      <span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-[#d6e0e6]">
        <span className="trip-move absolute inset-y-0 left-0 bg-navy" style={{width:shown===0?0:shown===1?"100%":place.left}}/>
      </span>
      <span className="trip-move absolute top-0 grid size-[34px] -translate-x-1/2 place-items-center rounded-full bg-brand text-white shadow-[0_4px_12px_#c4531f59]" style={place}><Plane size={20}/></span>
    </div>
    <p className="flex justify-between text-sm text-sub"><span>{korean(from)} 출발</span><span>{korean(to)} 도착</span></p>
  </section>;
}
