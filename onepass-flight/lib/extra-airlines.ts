import type { Airport, Flight } from "./flight";
import { easyJet, ryanair, tap, lot, vietjet, vietnam, singapore, peach, aeroK, airPremia, asiana, common, eastar, jejuAir, jinAir, trinity } from "./airline-rules";

const european = {U2:easyJet, FR:ryanair, TP:tap, LO:lot};
const routes = {
  U2:["PRG-LGW"], FR:["STN-OPO","PRG-STN"],
  TP:["LIS-BCN","LHR-OPO","LGW-OPO","LHR-LIS","LIS-MAD"],
  LO:["BCN-WAW","WAW-ICN","MAD-WAW"],
};

function europeanPolicy(f:Flight, code:keyof typeof european) {
  const data = european[code];
  const from = f.departure.code, to = f.arrival.code;
  const covered = routes[code].includes(from+"-"+to) || routes[code].includes(to+"-"+from);
  const {cm,kg,personalCm,personalKg} = data.carryOn;
  return {
    name:data.name, source:code==="LO" && [from,to].includes("ICN") ? lot.sources.longHaul : data.sources.baggage, sourceLabel:"공식 수하물 안내",
    region:from+" → "+to, choices:covered ? data.fares : [], note:data.note,
    rule:(fare:string)=>{
      const selected = data.fares.find(item=>item.id===fare)!;
      return {
        count:selected.count, kg:selected.count ? kg : personalKg ?? Infinity,
        height:cm[0], width:cm[1], depth:cm[2], personalItem:true, personalCm,
        personalKg:personalKg ?? undefined, separateWeights:true,
        total:Infinity, pieces:selected.checkedPieces, perBag:data.checked.perBagKg ?? Infinity,
        holdSize:data.checked.sumCm,
        ...(code==="LO" && {cabinSumCm:lot.carryOn.cabinSumCm}),
      };
    },
  };
}

// Read for nonstop flights between Korea and one country each. Other routes of these airlines get no answer.
const asian = {VJ:vietjet, VN:vietnam, SQ:singapore, MM:peach};
const abroad:Record<keyof typeof asian,{country:string;icao:RegExp;codes:string}> = {
  VJ:{country:"베트남",icao:/^VV/,codes:"SGN HAN DAD CXR PQC HPH DLI"},
  VN:{country:"베트남",icao:/^VV/,codes:"SGN HAN DAD CXR PQC HPH DLI"},
  SQ:{country:"싱가포르",icao:/^WSSS$/,codes:"SIN"},
  MM:{country:"일본",icao:/^RJ|^RO/,codes:"KIX NRT HND NGO FUK OKA CTS"},
};
type AsianFare = {id:string;label:string;cabinKg:number;checkedKg?:number;checkedPieces?:number;perBagKg?:number};
type AsianCabin = {count:number;width:number;depth:number;height?:number;sumCm?:number;personalCm?:number[];separateWeights?:boolean};

function asianPolicy(f:Flight, code:keyof typeof asian) {
  const data = asian[code], {country,icao,codes} = abroad[code];
  const other = korean(f.departure) ? f.arrival : korean(f.arrival) ? f.departure : null;
  const covered = other && (other.icao ? icao.test(other.icao) : codes.split(" ").includes(other.code));
  const fares:AsianFare[] = data.fares, {sumCm,...cabin}:AsianCabin = data.carryOn;
  return {
    name:data.name, source:data.sources.baggage, sourceLabel:"공식 수하물 안내",
    region:"한국–"+country, choices:covered ? fares : [], note:data.note,
    rule:(fare:string)=>{
      const {cabinKg,checkedKg,checkedPieces,perBagKg} = fares.find(item=>item.id===fare)!;
      return {...cabin, kg:cabinKg, personalItem:true, ...(sumCm && {sumOnlyCm:sumCm}),
        total:checkedKg??Infinity, pieces:checkedPieces??Infinity, perBag:perBagKg??Infinity, holdSize:data.checked.sumCm};
    },
  };
}

export const twSource = trinity.sources.baggage;
export const ljSource = jinAir.sources.domestic;
export const korean = (a:Airport) => a.icao?.startsWith("RK") || "GMP CJU PUS TAE CJJ KWJ USN ICN MWX RSU HIN KPO WJU KUV YNY".split(" ").includes(a.code);
function checked(rule:{totalKg?:number;pieces?:number;perBagKg?:number;sumCm:number|null}) {
  return {total:rule.totalKg??Infinity,pieces:rule.pieces??Infinity,perBag:rule.perBagKg??Infinity,holdSize:rule.sumCm};
}
export function carrier(f:Flight) {
  const name = f.airline ?? "";
  if (/^(U2|EZY|EJU|EZS)\d/.test(f.number)) return "U2";
  if (/^(FR|RYR)\d/.test(f.number)) return "FR";
  if (/^(TP|TAP)\d/.test(f.number)) return "TP";
  if (/^(LO|LOT)\d/.test(f.number)) return "LO";
  if (/^(VJ|VJC)\d/.test(f.number)) return "VJ";
  if (/^(VN|HVN)\d/.test(f.number)) return "VN";
  if (/^(SQ|SIA)\d/.test(f.number)) return "SQ";
  if (/^(MM|APJ)\d/.test(f.number)) return "MM";
  if (/^(OZ|AAR)\d/.test(f.number) || /^(Asiana|아시아나)/i.test(name)) return "OZ";
  if (/^(LJ|JNA)\d/.test(f.number) || /^(Jin Air|JinAir|진에어)/i.test(name)) return "LJ";
  if (/^(TW|TWB)\d/.test(f.number) || /^(T.?way|Trinity Airways|티웨이|트리니티)/i.test(name)) return "TW";
  if (/^(ZE|ESR)\d/.test(f.number) || /^(Eastar|이스타)/i.test(name)) return "ZE";
  if (/^(RF|EOK)\d/.test(f.number) || /^(Aero\s?K|에어로케이)/i.test(name)) return "RF";
  if (/^(YP|APZ)\d/.test(f.number) || /^(Air Premia|에어프레미아)/i.test(name)) return "YP";
  if (name ? /^(Jeju\s*Air|제주항공)(?:\s|$)/i.test(name) : /^(7C|JJA)\d/.test(f.number)) return "7C";
}
export function policy(f:Flight) {
  const code = carrier(f);
  if (!code) return;
  if (code==="FR" || code==="U2" || code==="TP" || code==="LO") return europeanPolicy(f,code);
  if (code==="VJ" || code==="VN" || code==="SQ" || code==="MM") return asianPolicy(f,code);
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
  const base = {personalItem:false,perBag:Infinity,pieces:Infinity,
    total:Infinity,holdSize:common.checkedSumCm as number|null,eachCabin:Infinity,unverifiedPersonal:false,provisional:false};
  if (code==="7C") {
    // Domestic flights keep their own card and fee guide.
    if (domestic) return;
    const {kg,sumCm,pacific:island} = jejuAir.international;
    return {name:jejuAir.name,source:jejuAir.sources.checked,sourceLabel:"공식 위탁 규정",
      region:pacific?"괌·사이판":"국제선",choices:other?jejuAir.fares:[],
      note:`위탁 가방 하나는 최대 ${common.checkedMaxKg} kg이에요. 추가 구매 내역은 예약 확인서에서 확인하세요.`,
      rule:(fare:string)=>({...base,...jejuAir.carryOn,...(pacific
        ? {pieces:island.pieces[fare as keyof typeof kg],perBag:island.perBagKg,holdSize:island.sumCm}
        : {total:kg[fare as keyof typeof kg],holdSize:sumCm})})};
  }
  if (code==="ZE" || code==="RF") {
    const data = code==="ZE" ? eastar : aeroK;
    const table:Record<string,number> = data.checked[domestic?"domestic":"international"];
    return {name:data.name,source:data.sources.checked,sourceLabel:"공식 위탁 규정",
      region:domestic?"국내선":"국제선",choices:domestic||other?data.fares:[],note:data.note,
      rule:(fare:string)=>({...base,...data.carryOn,unverifiedPersonal:true,total:table[fare],holdSize:data.checked.sumCm})};
  }
  if (code==="YP") {
    // The allowance differs by region, so an unknown airport gets no answer.
    const known = !domestic && other && (region || america || asia);
    const table:Record<string,{pieces:number;perBagKg:number}> = airPremia.checked[america?"americas":"other"];
    const {width,depth,personalCm,cabinSumCm,personalSumCm,economy,wide} = airPremia.carryOn;
    return {name:airPremia.name,source:airPremia.sources.baggage,sourceLabel:"공식 무료 수하물 안내",
      region:america?"미주":"미주 외 국제선",choices:known?airPremia.fares:[],note:airPremia.note,
      rule:(fare:string)=>({...base,width,depth,personalCm,cabinSumCm,personalSumCm,...(fare==="wide"?wide:economy),
        pieces:table[fare].pieces,perBag:table[fare].perBagKg,holdSize:airPremia.checked.sumCm})};
  }
  if (code==="OZ") {
    const legacy = f.departureDate < asiana.mergedFrom;
    const covered = domestic || america || asia || europe || australia || ["SIN","CGK"].includes(airport);
    return {name:asiana.name,source:asiana.sources.merger,sourceLabel:"대한항공 통합 안내", region:domestic?"국내선":america?"미주":"미주 외 국제선",
      choices:legacy && covered ? asiana.fares : [],
      note:legacy ? "통합 전 일반석 참고 기준입니다. 개인 소지품과 실제 허용량은 당시 전자항공권을 확인하세요." : "통합 후 예약 확인서의 KE 편명으로 다시 조회하세요.",
      rule:()=>({...base,...asiana.carryOn,unverifiedPersonal:true,provisional:true,
        ...checked(asiana.checked[domestic?"domestic":america?"americas":"international"])})};
  }
  if (code==="LJ") {
    const {jejuAirports, jejuKg, personalCm, sumCm} = jinAir.domesticCarryOn;
    const jejuRoute = [f.departure.code, f.arrival.code].includes("CJU") &&
      jejuAirports.some(code => code === f.departure.code || code === f.arrival.code);
    const guam = airport==="GUM";
    const table = jinAir.checked[domestic?"domestic":guam||australia?"guamAustralia":"international"];
    const regular = asia || airport==="SIN" || airport==="CGK";
    return {name:jinAir.name,source:domestic?ljSource:jinAir.sources.international,sourceLabel:domestic?"공식 무료 위탁 수하물 안내":"국제여객운송약관",
      region:domestic?"국내선":guam||australia?"괌·호주":"국제선",
      choices:jinAir.fares.filter(o=>(domestic||regular||guam||australia) && o.id in table),
      note:domestic?`기내 가방은 손잡이와 바퀴를 포함해 세 변 합 ${sumCm}cm 이내예요. 좌석 아래에 넣을 수 있는 노트북·서류 가방·핸드백 중 1개를 추가로 가져갈 수 있어요. 개인 소지품 무게 합산 여부는 항공사에 확인하세요.`:"일반석 공개 약관의 참고값입니다. 최신 약관은 항공권에 표시된 위탁 허용량과 크기를 우선하므로 예약 내역을 확인하세요.",
      rule:(fare:string)=>({...base,...jinAir.carryOn,unverifiedPersonal:!domestic,provisional:!domestic,
        ...(domestic && {personalItem:true, personalCm, separateWeights:true,
          kg:jejuRoute ? jejuKg : jinAir.carryOn.kg}),
        ...checked({...table[fare as "economy"],sumCm:table.sumCm})})};
  }
  const central = ["UBN","ULN","TAS"].includes(airport) || /^(ZM|UTT)/.test(region);
  const piece = pacific || central || region.startsWith("C") || ["YVR","YYZ"].includes(airport);
  const long = europe || australia || ["SIN","CGK"].includes(airport);
  const old = f.departureDate<trinity.checked.changedFrom;
  const {weightKg,piece:pieceRule} = trinity.checked;
  const weights = australia && old ? weightKg.australiaBeforeChange : long ? weightKg.long : weightKg.short;
  const pieces = central && old ? pieceRule.centralAsiaBeforeChange : pieceRule.regular;
  return {name:trinity.name,source:twSource,sourceLabel:"공식 무료 수하물 안내",
    choices:domestic||piece||long||asia?trinity.fares:[],
    region:domestic?"국내선":piece?"국제선 · 개수제":"국제선 · 무게제",
    note:`바퀴와 손잡이를 포함해 측정하세요. 위탁 가방 하나는 최대 ${common.checkedMaxKg} kg이며 공항별 크기 제한이 있을 수 있어요.`,
    rule:(fare:string)=>{
      const {width,depth,perBagKg,standard,business} = trinity.carryOn;
      const id = fare as keyof typeof weights;
      return {...base,width,depth,...(fare==="business"?business:standard),eachCabin:perBagKg,
        holdSize:pacific?trinity.checked.pacificSumCm:trinity.checked.sumCm,
        ...(piece ? {pieces:pieces[id],perBag:pieceRule.perBagKg} : {total:weights[id]})};
    }};
}

