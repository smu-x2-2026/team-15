import type { Flight } from "./flight";

// This record stays local. Never append it to Flight, Leg or a shared trip token.
export type Booking = { site:string; url:string; checkIn:string };
export const emptyBooking:Booking = {site:"",url:"",checkIn:""};

export function safeAddress(value:string) {
  const text=value.trim();
  if (!text || /[\s\\\u0000-\u001f\u007f]/.test(text)) return "";
  const address=/^https:\/\//i.test(text)?text:"https://"+text;
  if (!/^https:\/\/[^/?#@]+(?:[/?#]|$)/i.test(address)) return "";
  try {
    const url=new URL(address);
    if (url.username || url.password || url.protocol!=="https:" ||
        !url.hostname.includes(".") || url.hostname.endsWith(".") || url.hostname.startsWith(".")) return "";
    return url.href;
  } catch {return "";}
}

export function readBooking(value:string|null):Booking {
  if (!value) return emptyBooking;
  try {
    const data=JSON.parse(value);
    if (typeof data.site!=="string" || typeof data.url!=="string" || typeof data.checkIn!=="string") return emptyBooking;
    return {site:data.site.slice(0,60),url:safeAddress(data.url),checkIn:safeAddress(data.checkIn)};
  } catch {return emptyBooking;}
}

const sites:Record<string,[string,string]> = {
  KE:["대한항공","https://www.koreanair.com/check-in"],
  "7C":["제주항공","https://wcc.jejuair.net/ko/ibe/checkin/viewCheckin.do"],
  AF:["에어프랑스","https://wwws.airfrance.fr/en/check-in"],
  U2:["이지젯","https://www.easyjet.com/en/help/booking-and-check-in/check-in"],
  FR:["라이언에어","https://help.ryanair.com/hc/en-gb/articles/12888949622417-When-can-I-check-in"],
  BA:["영국항공","https://www.britishairways.com/travel/olcilandingpageauthreq/public/en_us"],
  LO:["LOT","https://www.lot.com/us/en/check-in"],
  TP:["TAP","https://www.flytap.com/en-us/check-in-information"],
  TW:["트리니티항공","https://www.trinityairways.com/app/reservation/searchCheckinItinerary"],
  LJ:["진에어","https://www.jinair.com/ready/checkin"],
  ZE:["이스타항공","https://main.eastarjet.com/service-guide/online-check-in"],
  RF:["에어로케이","https://www.aerok.com/ko-KR/boarding/check-in"],
  YP:["에어프레미아","https://www.airpremia.com/a/ko/checkin/online"],
  VJ:["비엣젯항공","https://www.vietjetair.com/en/pages/to-have-a-good-flight-1791358224234/how-to-check-in-1685510691899"],
  VN:["베트남항공","https://www.vietnamairlines.com/us/en/travel-information/check-in/online-check-in"],
  SQ:["싱가포르항공","https://www.singaporeair.com/en_UK/gr/travel-info/check-in/"],
};
const aliases:Record<string,string>={KAL:"KE",JJA:"7C",AFR:"AF",BAW:"BA",LOT:"LO",TAP:"TP",TWB:"TW",JNA:"LJ",ESR:"ZE",EOK:"RF",APZ:"YP",VJC:"VJ",HVN:"VN",SIA:"SQ"};

export function officialCheckIn(f:Flight) {
  if (f.codeshare===true || /^(canceled|cancelled)$/i.test(f.status??"")) return null;
  const code=f.number.toUpperCase().replace(/\s/g,"").match(/^([A-Z]{3}|[A-Z0-9]{2})\d/)?.[1]??"";
  const airline=aliases[code]??code;
  const site=sites[airline];
  return site ? {name:site[0],href:site[1],guide:["TP","LJ","ZE","U2","FR","VJ","SQ"].includes(airline)} : null;
}
