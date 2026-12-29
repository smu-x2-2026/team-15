import type { Airport, Flight } from "./flight";

function airport(code: string, icao: string, name: string, lat: number, lon: number) {
  return {code, icao, name, location:{lat,lon}, scheduledLocal:null};
}
const gmp = airport("GMP","RKSS","김포",37.56,126.8);
const cju = airport("CJU","RKPC","제주",33.51,126.49);
const icn = airport("ICN","RKSI","인천",37.46,126.44);
const cdg = airport("CDG","LFPG","파리 샤를드골",49.01,2.55);
const lis = airport("LIS","LPPT","리스본 포르텔라",38.77,-9.13);

function example(number:string, airline:string, fare:string, from:Airport, to:Airport, day:string, start:string, end:string, arrivalDay=day) {
  const flight:Flight = {
    number, airline, departureDate:day, codeshare:false, status:"Scheduled", checkedAt:"",
    departure:{...from,scheduledLocal:day+"T"+start},
    arrival:{...to,scheduledLocal:arrivalDay+"T"+end},
  };
  return {flight,fare};
}

const pus = airport("PUS","RKPK","김해",35.18,128.94);
const prg = airport("PRG","LKPR","프라하 바츨라프 하벨",50.10,14.26);
const lgw = airport("LGW","EGKK","런던 게트윅",51.15,-0.18);
const stn = airport("STN","EGSS","런던 스탠스테드",51.89,0.24);
const opo = airport("OPO","LPPR","포르투 프란시스쿠 드 사 카르네이루",41.24,-8.68);
const bcn = airport("BCN","LEBL","바르셀로나 엘프라트",41.30,2.08);
const waw = airport("WAW","EPWA","바르샤바",52.17,20.97);

export const examples = [
  {name:"유럽 한 달 여행",route:"인천 출발 · 항공편 6개",legs:[
    example("KE901","Korean Air","economy",icn,cdg,"2027-04-01","12:05+09:00","18:30+02:00"),
    example("U28990","easyJet","standard",prg,lgw,"2027-04-12","11:00+02:00","12:10+01:00"),
    example("FR1275","Ryanair","basic",stn,opo,"2027-04-18","08:10+01:00","10:35+01:00"),
    example("TP1036","TAP Air Portugal","classic",lis,bcn,"2027-04-24","14:00+01:00","16:55+02:00"),
    example("LO438","LOT Polish Airlines","standard",bcn,waw,"2027-04-30","10:30+02:00","13:35+02:00"),
    example("LO97","LOT Polish Airlines","standard",waw,icn,"2027-04-30","16:10+02:00","10:00+09:00","2027-05-01"),
  ]},
  {name:"제주 왕복", route:"김포 · 제주 · 김포", legs:[
    example("KE1013","Korean Air","economy",gmp,cju,"2027-02-12","09:00+09:00","10:10+09:00"),
    example("7C102","Jeju Air","standard",cju,gmp,"2027-02-15","17:30+09:00","18:40+09:00"),
  ]},
  {name:"포르투갈 여행",route:"인천 · 파리 · 리스본", legs:[
    example("KE901","Korean Air","economy",icn,cdg,"2027-02-12","12:05+09:00","18:30+01:00"),
    example("AF1124","Air France","light",cdg,lis,"2027-02-12","20:45+01:00","22:25+00:00"),
  ]},
  {name:"국내 3구간",route:"김포 · 제주 · 부산 · 김포",legs:[
    example("KE1013","Korean Air","economy",gmp,cju,"2027-03-12","09:00+09:00","10:10+09:00"),
    example("LJ562","Jin Air","economy",cju,pus,"2027-03-14","11:00+09:00","12:00+09:00"),
    example("TW962","Trinity Airways","smart",pus,gmp,"2027-03-16","16:30+09:00","17:35+09:00"),
  ]},
];
