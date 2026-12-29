// Every baggage number lives in data/. Edit the JSON files, not the code.
import * as common from "../data/common.json";
import * as jejuAir from "../data/airlines/7C.json";
import * as airFrance from "../data/airlines/AF.json";
import * as koreanAir from "../data/airlines/KE.json";
import * as jinAir from "../data/airlines/LJ.json";
import * as asiana from "../data/airlines/OZ.json";
import * as aeroK from "../data/airlines/RF.json";
import * as trinity from "../data/airlines/TW.json";
import * as airPremia from "../data/airlines/YP.json";
import * as eastar from "../data/airlines/ZE.json";
import unconfirmed from "../data/unconfirmed.json";
import * as easyJet from "../data/airlines/U2.json";
import * as ryanair from "../data/airlines/FR.json";
import * as tap from "../data/airlines/TP.json";
import * as lot from "../data/airlines/LO.json";
import * as vietjet from "../data/airlines/VJ.json";
import * as vietnam from "../data/airlines/VN.json";
import * as singapore from "../data/airlines/SQ.json";
import * as peach from "../data/airlines/MM.json";
export {easyJet,ryanair,tap,lot,vietjet,vietnam,singapore,peach};

export { common, jejuAir, airFrance, koreanAir, jinAir, asiana, trinity, eastar, aeroK, airPremia, unconfirmed };
export const won = (price: number) => price.toLocaleString("en-US") + "원";
export const personalItemSize = common.personalItemCm.join(" × ") + " cm";
export const cabinTotalLabel = (count: number, kg: number, dutyFree = false) =>
  `기내 가방 ${count}개 + 개인 소지품 1개${dutyFree ? "(면세품 포함)" : ""} · 합계 ${kg}kg 이내`;
export const trinityCabinSize = `세 변 합 ${trinity.carryOn.sumCm}cm 이내 · 각 변 ${[
  common.cabinHeightCm, trinity.carryOn.width, trinity.carryOn.depth,
].join("×")}cm 이내 · 손잡이와 바퀴 포함`;
export const koreanCabinSize = `세 변 합 ${koreanAir.carryOn.sumCm}cm 이내 또는 ${[
  common.cabinHeightCm, koreanAir.carryOn.width, koreanAir.carryOn.depth,
].join("×")}cm 이내 · 손잡이와 바퀴 포함`;
// Some airlines publish only the sum of the three sides, so no side limits are shown for them.
export const cabinSize = (rule: { height?:number; width: number; depth: number; sumOnlyCm?:number }) =>
  rule.sumOnlyCm ? `세 변 합 ${rule.sumOnlyCm} cm` : `${rule.height ?? common.cabinHeightCm} × ${rule.width} × ${rule.depth} cm`;
