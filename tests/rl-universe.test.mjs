import test from "node:test";
import assert from "node:assert/strict";
import { universePage, normalizeRLBars, evaluateRLUniverseBars } from "../rl-universe.js";
import { calculateRLPullback } from "../market-metrics.js";
const candles=Array.from({length:220},(_,i)=>({t:1700000000+i*86400,o:100+i*.15,h:101+i*.15,l:99+i*.15,c:100.4+i*.15,v:1000+i}));
test("batch size five, stable deduplication and no futures in equity/crypto universe",()=>{
 const items=Array.from({length:13},(_,i)=>({symbol:"TEST"+i,type:"Stock"}));
 const selected=[...items,items[0],{symbol:"ESH7",type:"Futures"}];
 assert.equal(universePage(selected).total,13);
 assert.deepEqual([0,1,2].map(page=>universePage(selected,page).items.length),[5,5,3]);
 assert.equal(universePage(selected,20).page,2);
});
test("provider normalization rejects missing/invalid prices, sorts and deduplicates",()=>{
 const b=normalizeRLBars([candles[1],candles[0],candles[1],{...candles[0],t:1700040000,c:null},{...candles[0],t:1700040001,h:2}]);
 assert.equal(b.length,2); assert.equal(b[0].t,1700000000000);assert.equal(b[1].t,1700086400000);
});
test("uses exactly the same RL engine and does not invent a setup for short history",()=>{
 const evaluated=evaluateRLUniverseBars(candles,"1d");
 assert.deepEqual(evaluated.signal,calculateRLPullback(normalizeRLBars(candles),"1d"));
 assert.equal(evaluated.count,220);
 assert.equal(evaluateRLUniverseBars(candles.slice(0,20),"1d").classification,"Insufficient history");
 assert.equal(evaluateRLUniverseBars([],"1d").signal.ready,false);
 assert.throws(()=>evaluateRLUniverseBars(candles,"bad"));
});
