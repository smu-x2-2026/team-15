import { common } from "./airline-rules";
import { limits, type Segment } from "./baggage-rules";

export type BagSize = { h:number; w:number; d:number };

// The size that fits every leg. null when a leg is unknown or has no cabin bag, so nothing is guessed.
export function commonCabinSize(segments:Segment[]):BagSize|null {
  const rules = segments.map(limits);
  if (!rules.length || rules.some(r => !r?.count)) return null;
  const size = { h:Math.min(...rules.map(r=>r!.height??common.cabinHeightCm)), w:Math.min(...rules.map(r => r!.width)), d:Math.min(...rules.map(r => r!.depth)) };
  return Object.values(size).every(n => Number.isFinite(n) && n>0) ? size : null;
}

export const validSize = (value:string) => +value>0 && +value<=999 && /^\d+(\.\d{1,2})?$/.test(value);
