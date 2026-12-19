// RL universe: bounded, manual research using the original RL rule engine.
import { calculateRLPullback } from "./market-metrics.js";
export const RL_BATCH_SIZE = 5;
export const RL_INTERVALS = Object.freeze(["1d","4h","1h","15m","5m"]);

export function universePage(items, page = 0) {
  const unique = [...new Map(items.filter(item=>item && typeof item.symbol==="string" && ["Stock","ETF","Crypto"].includes(item.type)).map(item=>[item.symbol,item])).values()];
  const pages = Math.ceil(unique.length / RL_BATCH_SIZE);
  const current = Math.max(0, Math.min(pages-1, Number.isInteger(page)?page:0));
  return {items:unique.slice(current*RL_BATCH_SIZE,(current+1)*RL_BATCH_SIZE),total:unique.length,pages,page:current};
}

function finite(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}
function stamp(value) {
  const n=finite(value);
  // Provider candles use Unix seconds, milliseconds or ISO date/time.
  if(n!==null) return n>1e12?n:n*1000;
  if(typeof value==="string"&&/^\d{4}-\d{2}-\d{2}/.test(value)) return Date.parse(value);
  return NaN;
}
export function normalizeRLBars(rows) {
  const byTime = new Map();
  for(const row of Array.isArray(rows)?rows:[]) {
    if(!row || typeof row!=="object")continue;
    const t=stamp(row.t),o=finite(row.o),h=finite(row.h),l=finite(row.l),c=finite(row.c),v=finite(row.v);
    if(!Number.isFinite(t)||t<=0||t>8.64e15||[o,h,l,c].some(n=>n===null||n<=0)||
      h<Math.max(o,c,l)||l>Math.min(o,c,h))continue;
    byTime.set(t,{t,o,h,l,c,v:v!==null&&v>=0?v:null});
  }
  return [...byTime.values()].sort((a,b)=>a.t-b.t);
}
export function evaluateRLUniverseBars(raw, interval) {
  if(!RL_INTERVALS.includes(interval))throw new Error("Unsupported RL universe timeframe.");
  const bars=normalizeRLBars(raw);
  const signal=calculateRLPullback(bars,interval);
  const classification=signal.ready?(signal.direction==="Long"?"Ready · long":"Ready · short"):
    bars.length<200?"Insufficient history":signal.direction?"Watch · "+signal.direction.toLowerCase():
    signal.confluence===null?"Mixed / no clear setup":"Wait";
  return {signal,classification,count:bars.length,asOf:bars.length?new Date(bars.at(-1).t).toISOString():null};
}
