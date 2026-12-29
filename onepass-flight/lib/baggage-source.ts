import type { Flight } from "./flight";
import { easyJet, ryanair, tap, lot, vietjet, vietnam, singapore, peach } from "./airline-rules";
import { aeroK, airFrance, airPremia, asiana, eastar, jejuAir, jinAir, koreanAir, trinity } from "./airline-rules";
import { isAirFranceLisbon } from "./baggage-rules";
import { carrier, korean } from "./extra-airlines";
import { isKoreanAirFlight } from "./korean-air-baggage";

type Source = { code:string; name:string; verifiedAt:string|null; aiCheckedAt:string|null; sources:Record<string,string> };
const byCode:Record<string,Source> = {OZ:asiana,LJ:jinAir,TW:trinity,ZE:eastar,RF:aeroK,YP:airPremia,"7C":jejuAir,U2:easyJet,FR:ryanair,TP:tap,LO:lot,VJ:vietjet,VN:vietnam,SQ:singapore,MM:peach};

export function airlineSource(f:Flight):Source|null {
  const code = carrier(f);
  if (code) return byCode[code];
  return isAirFranceLisbon(f) ? airFrance : isKoreanAirFlight(f) ? koreanAir : null;
}

// verifiedAt is a person's check. aiCheckedAt is only an AI reading of the official page.
export function checkedNote(f:Flight) {
  const source = airlineSource(f);
  if (source?.verifiedAt) return `공식 페이지와 대조한 날 · ${source.verifiedAt}`;
  if (source?.code === "LJ" && korean(f.departure) && korean(f.arrival))
    return `AI가 국내선 수하물 안내를 대조한 날 · ${jinAir.domesticCheckedAt} · 사람 확인 전`;
  if (source?.aiCheckedAt) return `AI가 공식 페이지와 대조한 날 · ${source.aiCheckedAt} · 사람 확인 전`;
  return "아직 공식 페이지와 대조하지 못한 값이에요. 예약 내역을 확인하세요.";
}
