export function Plane({size}:{size:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path transform="rotate(90 12 12)" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>;
}

// A thin route line with a plane on it. at is how much of the flight has passed, 0 to 1.
export function FlightPath({at=0,tone="bg-white"}:{at?:number;tone?:string}) {
  return <span aria-hidden="true" className="relative block h-7 w-full">
    <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded bg-[#c5d6df]"/>
    <span className={"absolute right-0 top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-navy "+tone}/>
    <span className={"absolute top-0 grid h-7 w-[34px] place-items-center text-navy "+tone} style={{left:`calc(${at} * (100% - 34px))`}}><Plane size={28}/></span>
  </span>;
}
