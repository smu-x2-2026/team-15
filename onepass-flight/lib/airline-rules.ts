// Every baggage number lives in data/. Edit the JSON files, not the code.
import * as common from "../data/common.json";
import * as jejuAir from "../data/airlines/7C.json";
import * as airFrance from "../data/airlines/AF.json";
import * as koreanAir from "../data/airlines/KE.json";
import * as jinAir from "../data/airlines/LJ.json";
import * as asiana from "../data/airlines/OZ.json";
import * as trinity from "../data/airlines/TW.json";

export { common, jejuAir, airFrance, koreanAir, jinAir, asiana, trinity };
export const won = (price: number) => price.toLocaleString("en-US") + "원";
export const personalItemSize = common.personalItemCm.join(" × ") + " cm";
export const cabinSize = (rule: { width: number; depth: number }) =>
  `${common.cabinHeightCm} × ${rule.width} × ${rule.depth} cm`;
