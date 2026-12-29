import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const turn=Math.PI*2, limit=(n:number,most:number)=>Math.max(-most,Math.min(most,n));

// The first screen: drifting sky with a 3D plane that can be dragged around.
export function Hero({children}:{children:ReactNode}) {
  const box=useRef<HTMLElement>(null);
  const [photo,setPhoto]=useState(false); // Shown instead when 3D is not available.
  useEffect(()=>{
    const hero=box.current!;
    const canvas=document.createElement("canvas");
    canvas.className="absolute inset-0 -z-10 size-full touch-pan-y cursor-grab active:cursor-grabbing";
    canvas.setAttribute("aria-hidden","true");
    const stop=new AbortController(), {signal}=stop;
    let frame=0, watch:IntersectionObserver|undefined;
    const fallback=()=>{cancelAnimationFrame(frame);canvas.remove();if(!signal.aborted)setPhoto(true);};
    import("../lib/plane-3d").then(({plane3d})=>{
      if (signal.aborted) return;
      const draw=plane3d(canvas);
      if (!draw) return fallback();
      hero.append(canvas);
      const still=matchMedia("(prefers-reduced-motion: reduce)");
      let time=0, last=0, mouseX=0, mouseY=0, leanX=0, leanY=0, yaw=0, pitch=0, spin=0;
      let drag:{x:number;y:number}|null=null;
      hero.addEventListener("pointermove",e=>{
        const r=hero.getBoundingClientRect();
        if (e.pointerType==="mouse") {mouseX=(e.clientX-r.left)/r.width*2-1;mouseY=(e.clientY-r.top)/r.height*2-1;}
        if (!drag) return;
        spin=(e.clientX-drag.x)*.008;yaw+=spin;
        pitch=limit(pitch+(e.clientY-drag.y)*.003,.5);
        drag={x:e.clientX,y:e.clientY};
      },{signal});
      hero.addEventListener("pointerleave",()=>{mouseX=mouseY=0;},{signal});
      canvas.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY};spin=0;canvas.setPointerCapture(e.pointerId);},{signal});
      for (const end of ["pointerup","pointercancel"] as const) canvas.addEventListener(end,()=>{drag=null;},{signal});
      canvas.addEventListener("webglcontextlost",fallback,{signal});
      const paint=(now:number)=>{
        frame=requestAnimationFrame(paint);
        const step=last?Math.min(.05,(now-last)/1000):0, f=step*60;
        last=now;time+=step;
        const move=still.matches?0:1;
        leanX+=(mouseX*move-leanX)*Math.min(1,.06*f);leanY+=(mouseY*move-leanY)*Math.min(1,.06*f);
        if (!drag) {
          // Keep turning for a moment, then face forward again.
          yaw+=spin*f;spin*=Math.pow(.94,f);
          if (Math.abs(spin)<.002) {spin=0;yaw+=(Math.round(yaw/turn)*turn-yaw)*.012*f;pitch*=Math.pow(.985,f);}
        } else spin*=Math.pow(.8,f);
        const near=move?1-Math.pow(1-Math.min(1,time/2.2),3):1; // Flies in once.
        const bob=Math.sin(time*.9)*move, sway=Math.sin(time*.55+1)*move;
        const narrow=hero.clientWidth<600, distance=narrow?25:15.6;
        draw({
          yaw:-.55+yaw+leanX*.22+sway*.07, pitch:.13+pitch-leanY*.1+bob*.025, roll:.44+bob*.07+leanX*.12+(1-near)*.5,
          x:(narrow?.8:distance*.1077*hero.clientWidth/hero.clientHeight)-(1-near)*13+sway*.12,
          y:(narrow?-1.05:.72)+bob*.14-(1-near)*2.2, distance:distance+(1-near)*16, time:time*move,
        });
      };
      // Draw only while the first screen is visible.
      watch=new IntersectionObserver(([entry])=>{cancelAnimationFrame(frame);last=0;if(entry.isIntersecting)frame=requestAnimationFrame(paint);});
      watch.observe(hero);
    }).catch(fallback);
    return ()=>{
      stop.abort();watch?.disconnect();cancelAnimationFrame(frame);canvas.remove();
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
    };
  },[]);
  return <section ref={box} className={"relative isolate -mx-2 h-[400px] overflow-hidden rounded-[22px] bg-[#0b4a78] px-6 py-8 text-white select-none sm:mx-0 sm:h-[430px] sm:rounded-[28px] sm:px-14 sm:py-16 "+(photo?"sky":"")}>
    {!photo && <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20">
      <div className="drift top-[-14%] h-[150%] [animation-duration:200s] sm:top-[-31%] sm:h-[174%]">{[0,1,2,3].map(i=><img key={i} src="/sky-clear.webp" alt="" width={1536} height={1024}/>)}</div>
      <div className="absolute inset-0 bg-linear-to-r from-[#0a2438b8] to-[#0a24381f] to-60%"/>
    </div>}
    {!photo && <div aria-hidden="true" className="drift pointer-events-none bottom-[-14%] h-[62%] opacity-35 blur-[6px] [animation-duration:38s]">{[0,1,2,3].map(i=><img key={i} src="/clouds.webp" alt="" width={768} height={205}/>)}</div>}
    <div className="pointer-events-none relative">{children}</div>
  </section>;
}
