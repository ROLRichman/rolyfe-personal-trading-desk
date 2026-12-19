import test from "node:test";
import assert from "node:assert/strict";
import { reconcileSchwabExport, scanBatch, indicatorPosition } from "../schwab-watchlist.js";
const groups = [{name:"Core"},{name:"Other"}];
const makeRow = (symbol, overrides={}) => ({
  symbol, reported_description:"Example security", asset_category_inferred:"Equity / listed security",
  source_status:"Not marked invalid", review_status:"Unverified candidate",
  review_notes:"", watchlists:["Core"], ...overrides
});
const input = symbols => ({schema_version:1,summary:{source_date:"2026-01-01"},watchlists:groups,symbols});
const library = [{symbol:"ABC",type:"Stock"},{symbol:"XYZ",type:"Crypto"},{symbol:"DEF",type:"ETF"},{symbol:"QQZ",type:"Stock"}];
test("preserves groups, flags invalid and conflicts, does not substitute symbols",()=>{
  const report = reconcileSchwabExport(input([
    makeRow("ABC",{watchlists:["Core","Other"]}), makeRow("DXY",{asset_category_inferred:"Index"}),
    makeRow("BAD",{source_status:"Invalid in export",review_status:"Review required"}),
    makeRow("XYZ"),makeRow("DEF",{asset_category_inferred:"ETF / ETP"}),makeRow("NEW")
  ]),library);
  assert.deepEqual(report.counts,{matched:2,new:1,review:2,unsupported:1,total:6,exactOverlap:3,libraryOnly:1,libraryTotal:4});
  assert.deepEqual(report.rows[0].groups,["Core","Other"]);
  assert.equal(report.rows.find(row=>row.symbol==="XYZ").state,"review");
  assert.deepEqual(scanBatch(report.rows,{group:"Other",mode:"matched"}).rows.map(row=>row.symbol),["ABC"]);
  assert.deepEqual(scanBatch(report.rows,{mode:"new"}).rows.map(row=>row.symbol),["NEW"]);
  assert.equal(scanBatch(report.rows,{mode:"all"}).rows.length,0);
});
test("rejects duplicates, malformed files and unknown groups",()=>{
  assert.throws(()=>reconcileSchwabExport(input([makeRow("ABC"),makeRow("ABC")]),library));
  assert.throws(()=>reconcileSchwabExport(input([makeRow("ABC",{watchlists:["Unknown"]})]),library));
  assert.throws(()=>reconcileSchwabExport({schema_version:2,symbols:[]},library));
  assert.throws(()=>reconcileSchwabExport(input([makeRow("<SCRIPT>")]),library));
});
test("twenty symbol batch limit and page boundaries",()=>{
  const rows = reconcileSchwabExport(input(Array.from({length:41},(_,i)=>makeRow("X"+i))),[]).rows;
  const batches=[0,1,2].map(page=>scanBatch(rows,{mode:"new",page}));
  assert.deepEqual(batches.map(x=>x.rows.length),[20,20,1]);
  assert.equal(new Set(batches.flatMap(x=>x.rows.map(r=>r.symbol))).size,41);
  assert.equal(scanBatch(rows,{mode:"new",page:999}).page,2);
});
test("actual indicator fields only, null not a price, no invented values",()=>{
  assert.equal(indicatorPosition({price:105,sma_20:100},"sma_20"),"Above");
  assert.equal(indicatorPosition({price:"95",sma_50:"100"},"sma_50"),"Below");
  assert.equal(indicatorPosition({price:100,sma_200:100},"sma_200"),"At");
  assert.equal(indicatorPosition({above_vwap:false},"vwap"),"Not above");
  assert.equal(indicatorPosition({price:null,sma_20:100},"sma_20"),"—");
  assert.equal(indicatorPosition({price:100,sma_20:""},"sma_20"),"—");
  assert.equal(indicatorPosition({price:100,sma_20:false},"sma_20"),"—");
  assert.equal(indicatorPosition({price:100,ema_20:80},"sma_20"),"—");
});
