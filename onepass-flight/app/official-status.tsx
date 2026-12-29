import type { Flight } from "../lib/flight";
import { checkedLabel } from "../lib/flight-updates";

// Only fixed official URLs. Never pass itinerary, booking data or the share link.
const sites:Record<string,[string,string]>={
  KE:["대한항공","www.koreanair.com/flight-status"],
  "7C":["제주항공","www.jejuair.net/ko/prepare/flight/viewScheduleInfo.do?index=2"],
  TW:["트리니티항공","www.trinityairways.com/app/serviceInfo/flightStatus"],
  LJ:["진에어","www.jinair.com/ready/flight?directID=flightCont02"],
  ZE:["이스타항공","main.eastarjet.com/service-guide/booking-flight/flight-status"],
  RF:["에어로케이","www.aerok.com/ko-KR/booking/flight-info"],
  UA:["유나이티드항공","www.united.com/en/us/flightstatus"],
  DL:["델타항공","www.delta.com/flightstatus/"],
  AF:["에어프랑스","wwws.airfrance.fr/en/flight-status"],
  BA:["영국항공","www.britishairways.com/travel/flightstatus/public/en_us"],
  U2:["이지젯","www.easyjet.com/en/flight-tracker"],
  FR:["라이언에어","help.ryanair.com/hc/en-us/articles/12890452972561-How-can-I-check-if-my-flight-is-on-time"],
  LO:["LOT","www.lot.com/us/en/flight-status"],
  TP:["TAP","www.flytap.com/en-us/flight-information"],
  CX:["캐세이퍼시픽","www.cathaypacific.com/cx/ko_KR/prepare-trip/flight-status.html"]
};
const aliases:Record<string,string>={KAL:"KE",JJA:"7C",TWB:"TW",AAR:"OZ",JNA:"LJ",ESR:"ZE",EOK:"RF",UAL:"UA",DAL:"DL",AFR:"AF",BAW:"BA",LOT:"LO",TAP:"TP",CPA:"CX"};

function siteOf(f:Flight) {
  const code=f.number.toUpperCase().replace(/\s/g,"").match(/^([A-Z]{3}|[A-Z0-9]{2})\d/)?.[1]??"";
  const legacy=(aliases[code]??code)==="OZ";
  return {legacy,site:sites[legacy?"KE":aliases[code]??code]};
}

export function OfficialLink({flight:f}:{flight:Flight}) {
  const {site}=siteOf(f);
  return site ? <a className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-navy underline-offset-4 hover:underline"
    href={"https://"+site[1]} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
    {site[0]} {site===sites.FR?"운항 확인 방법":"공식 출도착 조회"}<span aria-hidden="true">↗</span><span className="sr-only"> {f.number} 새 창</span>
  </a> : null;
}

// linked: the same official link is already shown next to this text.
export function OfficialStatus({flight:f,demo,notice=false,brief=false,linked=false}:{flight:Flight;demo:boolean;notice?:boolean;brief?:boolean;linked?:boolean}) {
  const {legacy,site}=siteOf(f);
  const manual=f.status==="Manual";
  if (brief && !legacy && !f.codeshare) return null;
  return <div className="text-sm leading-6 text-sub">
    {!brief && <div className="flex flex-wrap items-center gap-x-3">
      {!linked && <OfficialLink flight={f}/>}
      <span>{demo?"예시 일정 · 실제 조회 없음":manual?"직접 입력 · 운항 미조회":checkedLabel(f)}</span>
    </div>}
    {legacy && <p>기존 OZ 기록이에요. 2026년 12월 17일 이후 출발편은 예약 확인서에 새로 안내된 KE 편명으로 조회하세요.</p>}
    {f.codeshare && <p>공동운항편이에요. 항공권에 적힌 실제 운항사와 편명으로 확인하세요.</p>}
    {brief ? null : !site ? <p>공식 링크가 등록되지 않았어요. 운항사 홈페이지에서 편명과 출발일로 확인하세요.</p> :
      <details className="text-sm">
        <summary className="w-fit cursor-pointer text-sub underline underline-offset-4">조회 화면이 열리지 않나요?</summary>
        <p className="mt-1">
          {site===sites.LJ && <><a className="font-bold underline" href="https://www.jinair.com/ready/flightNumberInquiry" target="_blank" rel="noopener noreferrer">진에어 편명 조회</a>를 열어 보세요. </>}
          <a className="font-bold underline" href={"https://"+site[1].split("/")[0]+"/"} target="_blank" rel="noopener noreferrer">{site[0]} 홈페이지</a>에서 출도착 조회 또는 Flight Status를 선택하고 {legacy?"변경된 KE 편명과 출발일":f.number+" · "+f.departureDate}로 검색하세요.
        </p>
      </details>}
    {notice && !demo && !manual && <p>실제 운항 정보 반영이 늦어질 수 있어요. 출발 전 항공사에서 다시 확인하세요.</p>}
  </div>;
}
