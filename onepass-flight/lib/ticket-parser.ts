import { easyJet, ryanair, tap, lot, vietjet, vietnam, singapore, peach } from "./airline-rules";
export type Ticket = { number:string; date:string; fare:string };
const brands: Record<string, [string,string,RegExp][]> = {
  VJ:vietjet.fares.map(f=>[f.id,f.label,new RegExp("\\b"+f.label.toUpperCase()+"\\b")]),
  VN:vietnam.fares.map(f=>[f.id,f.label,/ECONOMY|일반석|이코노미/]),
  SQ:singapore.fares.map(f=>[f.id,f.label,new RegExp("\\b"+f.id.toUpperCase()+"\\b")]),
  MM:peach.fares.map(f=>[f.id,f.label,f.id==="standard" ? /\bSTANDARD\b(?!\s*PLUS)/ : new RegExp("\\b"+f.label.toUpperCase().replace(" ","\\s*")+"\\b")]),
  U2:easyJet.fares.map(f=>[f.id,f.label,/\bSTANDARD\b|스탠다드/]),
  FR:ryanair.fares.map(f=>[f.id,f.label,new RegExp("\\b"+f.label+"\\b")]),
  TP:tap.fares.map(f=>[f.id,f.label,new RegExp("\\b"+f.label+"\\b")]),
  LO:lot.fares.map(f=>[f.id,f.label,new RegExp("\\b"+f.label+"\\b")]),
  KE:[["saver","일반석 · 세이버",/\bSAVER\b|세이버/],["economy","일반석 · 세이버 제외",/ECONOMY\s*(?:STANDARD|FLEX|CLASSIC)|일반석\s*(?:스탠다드|플렉스)|세이버\s*제외/],["prestige","프레스티지석",/PRESTIGE|BUSINESS|프레스티지|비즈니스/],["premium","프리미엄석",/PREMIUM|프리미엄/],["first","일등석",/\bFIRST\b|일등석/],["cabin","일반석 · 세부 운임 미확인",/ECONOMY|일반석|이코노미/]],
  AF:[["basic","일반석 · Basic",/\bBASIC\b|베이직/],["light","일반석 · Light",/\bLIGHT\b|라이트/],["standard","일반석 · Standard",/\bSTANDARD\b|스탠다드|스탠더드/],["flex","일반석 · Flex",/\bFLEX\b|플렉스/]],
  "7C":[["basic","베이직",/\bBASIC\b|베이직/],["standard","스탠다드",/\bSTANDARD\b|스탠다드|스탠더드/],["biz-lite","BIZ LITE",/BIZ[\s-]*LITE|비즈\s*라이트/]],
  TW:[["event","이벤트",/\bEVENT\b|이벤트/],["smart","스마트",/\bSMART\b|스마트/],["business","비즈니스",/BUSINESS|비즈니스/],["normal","일반 운임",/\b(?:NORMAL|REGULAR)\b|일반\s*운임/]],
  LJ:[["jini","지니비즈",/(?:JINI|JINNY|JIN)\s*BIZ|지니\s*비즈/],["economy","일반석",/ECONOMY|일반석|이코노미/]],
  OZ:[["economy","일반석",/ECONOMY|일반석|이코노미/]],
  ZE:[["special","특가",/\bSPECIAL\b|특가/],["discount","할인",/\bDISCOUNT\b|할인\s*운임/],["regular","일반",/\b(?:NORMAL|REGULAR)\b|일반\s*운임/]],
  RF:[["standard","Standard",/\bSTANDARD\b|스탠다드/],["basic-lite","Basic Lite",/BASIC\s*LITE|베이직\s*라이트/],["ultra-lite","Ultra Lite",/ULTRA\s*LITE|울트라\s*라이트/]],
  YP:[["lite","이코노미 Lite",/\bLITE\b|라이트/],["standard","이코노미 Standard",/\bSTANDARD\b|스탠다드/],["flex","이코노미 Flex",/\bFLEX\b|플렉스/],["wide","와이드 프리미엄",/WIDE\s*PREMIUM|와이드\s*프리미엄/]],
};
const prefixes:Record<string,string>={KAL:"KE",AFR:"AF",JJA:"7C",AAR:"OZ",JNA:"LJ",TWB:"TW",ESR:"ZE",EOK:"RF",APZ:"YP",RYR:"FR",EZY:"U2",EJU:"U2",EZS:"U2",TAP:"TP",LOT:"LO",VJC:"VJ",HVN:"VN",SIA:"SQ",APJ:"MM"};
export function airlineCode(number:string) {
  const n=number.toUpperCase().replace(/\s/g,"");
  return prefixes[n.slice(0,3)]??n.slice(0,2);
}
export function fareChoices(number:string) { return brands[airlineCode(number)]??[]; }
function readFare(number:string, block:string) {
  const code=airlineCode(number);
  if (code==="FR" && /FAMILY\s*PLUS|FLEXI\s*PLUS|VALUE\s*PLUS/.test(block)) return "";
  if ((code==="VN" || code==="SQ") && /PREMIUM|BUSINESS|비즈니스|프리미엄/.test(block)) return "";
  if (code==="AF" && /PREMIUM|BUSINESS|비즈니스|프리미엄/.test(block)) return "";
  if (code==="KE" && /세이버\s*제외/.test(block)) return "economy";
  const candidates=fareChoices(number).filter(([, ,pattern])=>pattern.test(block));
  const precise=candidates.filter(([id])=>id!=="cabin");
  if(precise.length>1) return "";
  return (precise[0]??candidates[0])?.[0]??"";
}

const monthNames="JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
function iso(year:string,month:number,day:string) {
  const y=year.length===2?"20"+year:year;
  const candidate=y+"-"+String(month).padStart(2,"0")+"-"+day.padStart(2,"0");
  const date=new Date(candidate);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(candidate)?candidate:"";
}
function findDate(text:string) {
  const match=text.match(/\b(20\d{2})\s*[년./-]\s*(\d{1,2})\s*[월./-]\s*(\d{1,2})(?!\d)|\b(\d{1,2})[\s./-]*(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[\s,./-]*(20\d{2}|\d{2})(?!\d|:)|\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*[\s-]+(\d{1,2}),?\s+(20\d{2})\b|\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b/);
  if (!match) return "";
  const m=match;
  if (m[1]) return iso(m[1],+m[2],m[3]);
  if (m[4]) return iso(m[6],monthNames.indexOf(m[5])+1,m[4]);
  if (m[7]) return iso(m[9],monthNames.indexOf(m[7])+1,m[8]);
  if (+m[10]>12) return iso(m[12],+m[11],m[10]);
  if (+m[11]>12) return iso(m[12],+m[10],m[11]);
  return "";
}
const dep=/출발(?:일시|일자|일|시간)?|탑승일|DEPART(?:URE|S)?(?:\s*DATE)?|\bDEP\b|FLIGHT DATE/;
const junk=/발행일|결제일|발권일|예약일|생년월일|DATE OF ISSUE|ISSU(?:E|ED)\s*(?:DATE|ON)|BOOKING DATE|DATE OF BIRTH|VALID UNTIL|NOT VALID|BAGGAGE POLICY/;
export function parseTicket(raw:string):Ticket[] {
  const lines=raw.normalize("NFKC").toUpperCase().split(/\r?\n/).map(s=>s.replace(/\s+/g," ").trim()).filter(Boolean);
  // A departure date on its own line above each flight belongs to that flight.
  const anchors:{i:number;number:string}[]=[];
  lines.forEach((line,i)=>{
    if (/(?:\bPNR\b|BOOKING REF|예약\s*번호|RESERVATION CODE|TICKET NUMBER|항공권 번호)/.test(line) && !/FLIGHT|항공편|편명/.test(line)) return;
    const pattern=/(?:^|[^A-Z0-9])(?:(KAL|AFR|TWB|JNA|JJA|AAR|ESR|EOK|APZ|KE|AF|7C|LJ|TW|OZ|ZE|RF|YP|BX|VJ|VN|SQ|MM)|(?:항공편명?|편명|FLIGHT(?: NO\.?| NUMBER)?)\s*[:#]?\s*([A-Z][A-Z0-9]|\d[A-Z]))[ -]?(\d{1,4}[A-Z]?)(?![A-Z0-9])/g;
    for(const m of line.matchAll(pattern)) {
      const airline=m[1]??m[2];
      if (m[3].match(/^20\d\d$/) && /^[./-]\d/.test(line.slice(m.index!+m[0].length))) continue;
      if (/OPERATED BY|실제 운항/.test(line.slice(0,m.index)) && anchors.length) continue;
      anchors.push({i,number:(prefixes[airline]??airline)+m[3]});
    }
  });
  return anchors.map(({i,number},idx)=>{
    const stop=anchors[idx+1]?.i??lines.length;
    if (stop===i || anchors[idx-1]?.i===i) return {number,date:"",fare:""};
    const prior=lines.slice(Math.max((anchors[idx-1]?.i??-1)+1,i-3),i).filter(l=>!junk.test(l));
    const group=lines.slice(i,Math.min(i+12,stop)).filter(l=>!junk.test(l) || dep.test(l));
    if (prior.some(l=>dep.test(l)&&findDate(l)) && stop<lines.length && group.length>1 && dep.test(group[group.length-1]) && findDate(group[group.length-1])) group.pop();
    const dated=group.find(l=>dep.test(l)&&findDate(l));
    const nearby=prior.slice().reverse().find(l=>dep.test(l)&&findDate(l));
    const clean=group.filter(l=>!/(도착일|ARRIVAL)/.test(l)||dep.test(l));
    const date=findDate(clean[0]??"") || findDate(dated??"") || findDate(nearby??"") ||
      findDate(clean.join(" ")) || findDate(prior[prior.length-1]??"");
    const fare=readFare(number,group.join(" ")) || (idx===0 ? readFare(number,prior.join(" ")):"");
    return {number,date,fare};
  });
}
