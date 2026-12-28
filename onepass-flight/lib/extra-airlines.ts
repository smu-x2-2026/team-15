import type { Airport, Flight } from "./flight";

export const merger = "https://news.koreanair.com/?p=34478";
export const twSource = "https://www.trinityairways.com/app/serviceInfo/contents/1148";
export const ljSource = "https://files.jinair.com/documents/국내여객운송약관.pdf#page=13";
const ljInternational = "https://files.jinair.com/documents/국제여객운송약관_ENG.pdf#page=30";
const korean = (a:Airport) => a.icao?.startsWith("RK") || "GMP CJU PUS TAE CJJ KWJ USN ICN MWX RSU HIN KPO WJU KUV YNY".split(" ").includes(a.code);
const economy = {id:"economy",label:"일반석"};
const business = {id:"business",label:"비즈니스"};
const twFares = [{id:"event",label:"이벤트"},{id:"smart",label:"스마트"},{id:"normal",label:"일반"},business];
export function carrier(f:Flight) {
  const name = f.airline ?? "";
  if (/^(OZ|AAR)\d/.test(f.number) || /^(Asiana|아시아나)/i.test(name)) return "OZ";
  if (/^(LJ|JNA)\d/.test(f.number) || /^(Jin Air|JinAir|진에어)/i.test(name)) return "LJ";
  if (/^(TW|TWB)\d/.test(f.number) || /^(T.?way|Trinity Airways|티웨이|트리니티)/i.test(name)) return "TW";
}
export function policy(f:Flight) {
  const code = carrier(f);
  if (!code) return;
  const domestic = korean(f.departure) && korean(f.arrival);
  const other = korean(f.departure) ? f.arrival : korean(f.arrival) ? f.departure : null;
  const airport = other?.code ?? "";
  const region = other?.icao ?? "";
  const america = /^(K|PA|PH|C)/.test(region) || /^(LAX|JFK|SEA|SFO|HNL|YVR|YYZ|ORD|ATL)$/.test(airport);
  const pacific = ["GUM","SPN"].includes(airport);
  const australia = region.startsWith("Y") || ["SYD","MEL","BNE","PER"].includes(airport);
  const asia = /^(RJ|RO|VT|VV|RP|WM|WB|ZG|ZS|ZB|ZY|ZH|ZP|ZL|ZU|ZW|ZJ|RCT|VHH|VMM|VD|VL|WA|WS|VY|VH|RC|VM|VG|VI|VA|VE|VO|VN|VC|VR|WBS)/.test(region)
    || "NRT HND KIX FUK OKA CTS NGO BKK DAD SGN HAN CXR TPE HKG PEK PVG MNL CEB DPS KUL".split(" ").includes(airport);
  const europe = /^(LF|LI|LE|LD|LK|ED|EH|EG|LO|LS|EP|LH|LB|LG|LP|LT|EB|EK|EF|ES|EN)/.test(region)
    || "CDG FCO BCN ZAG FRA PRG LHR".split(" ").includes(airport);
  const base = {count:1,kg:10,personalItem:false,width:40,depth:20,perBag:Infinity,pieces:Infinity,
    total:Infinity,holdSize:158 as number|null,eachCabin:Infinity,unverifiedPersonal:false,provisional:false};
  if (code==="OZ") {
    const legacy = f.departureDate < "2026-12-17";
    const covered = domestic || america || asia || europe || australia || ["SIN","CGK"].includes(airport);
    return {name:"아시아나항공",source:merger,sourceLabel:"대한항공 통합 안내", region:domestic?"국내선":america?"미주":"미주 외 국제선",
      choices:legacy && covered ? [economy] : [],
      note:legacy ? "통합 전 일반석 참고 기준입니다. 개인 소지품과 실제 허용량은 당시 전자항공권을 확인하세요." : "통합 후 예약 확인서의 KE 편명으로 다시 조회하세요.",
      rule:()=>({...base,unverifiedPersonal:true,provisional:true,...(domestic?{total:20,holdSize:null}:{pieces:america?2:1,perBag:23})})};
  }
  if (code==="LJ") {
    const guam = airport==="GUM";
    const regular = asia || airport==="SIN" || airport==="CGK";
    return {name:"진에어",source:domestic?ljSource:ljInternational,sourceLabel:domestic?"국내여객운송약관 제27조":"국제여객운송약관",
      region:domestic?"국내선":guam||australia?"괌·호주":"국제선",
      choices:domestic?[economy,{id:"jini",label:"지니비즈"}]:regular||guam||australia?[economy]:[],
      note:domestic?"약관상 기본 휴대 가방 기준입니다. 추가 소지품과 위탁 크기는 항공사에서 확인하세요.":"일반석 공개 약관의 참고값입니다. 최신 약관은 항공권에 표시된 위탁 허용량과 크기를 우선하므로 예약 내역을 확인하세요.",
      rule:(fare:string)=>({...base,unverifiedPersonal:true,provisional:!domestic,...(guam||australia?{pieces:1,perBag:23}:{total:fare==="jini"?30:15,holdSize:null})})};
  }
  const central = ["UBN","ULN","TAS"].includes(airport) || /^(ZM|UTT)/.test(region);
  const piece = pacific || central || region.startsWith("C") || ["YVR","YYZ"].includes(airport);
  const long = europe || australia || ["SIN","CGK"].includes(airport);
  const old = f.departureDate<"2026-10-25";
  const weights = australia && old ? [23,30,30,40] : long ? [15,23,23,40] : [0,15,20,30];
  return {name:"트리니티항공(구 티웨이)",source:twSource,sourceLabel:"공식 무료 수하물 안내",
    choices:domestic||piece||long||asia?twFares:[],
    region:domestic?"국내선":piece?"국제선 · 개수제":"국제선 · 무게제",
    note:"바퀴와 손잡이를 포함해 측정하세요. 위탁 가방 하나는 최대 32 kg이며 공항별 크기 제한이 있을 수 있어요.",
    rule:(fare:string)=>{
      const biz = fare==="business";
      return {...base,personalItem:!biz,count:biz?2:1,kg:biz?20:10,eachCabin:10,holdSize:pacific?158:203,
        ...(piece ? {pieces:(central && old?2:1)+(biz?1:0),perBag:23} : {total:weights[twFares.findIndex(o=>o.id===fare)]})};
    }};
}

