import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {rlExample,RL_LEARNING_STEPS} from "../rl-learning.js";
test("fictional long and short risk ladders",()=>{
 const long=rlExample("Long"),short=rlExample("Short");
 assert.equal(long.r,1);assert.equal(short.r,1);
 assert.deepEqual(long.targets.map(x=>x.price),[101,102,103]);
 assert.deepEqual(short.targets.map(x=>x.price),[99,98,97]);
 assert.throws(()=>rlExample("Unknown"));
});
test("guide completes without a trade step or automatic submission",()=>{
 assert.equal(RL_LEARNING_STEPS.length,7);
 assert.ok(RL_LEARNING_STEPS.some(x=>x.action==="execution"));
 assert.ok(RL_LEARNING_STEPS.every(x=>x.title&&x.description&&x.example));
 assert.deepEqual(RL_LEARNING_STEPS.map(x=>x.action),["symbol","structure","position","planner","replay","execution","journal"]);
});

test("each lesson opens its own existing destination, not a broker submission",()=>{
 const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const handler=app.slice(app.indexOf("function openGuideDestination("),app.indexOf("function openRLUniverse("));
 for(const target of ["chartSymbol","rlPullbackPanel","rlEntryPrice","entryPrice","chartReplay","view-journal"]){
  assert.ok(handler.includes('"'+target+'"'),target+" not routed");
  assert.ok(html.includes('id="'+target+'"'),target+" missing from HTML");
 }
 assert.match(handler,/scrollToPaperTicket\(\)/);
 assert.doesNotMatch(handler,/requestSubmit|\.click\(|placeOrder|submitOrder/);
 assert.match(app,/data-select-instrument[^\n]*closePicker:false/);
 assert.match(app,/instrumentScanSelected[^\n]*openInstrumentScan\("active"\)/);
});
