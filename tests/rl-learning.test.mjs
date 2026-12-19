import test from "node:test";
import assert from "node:assert/strict";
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
 assert.ok(RL_LEARNING_STEPS.every(x=>x.title&&x.description&&x.example&&["chart","planner","execution","journal"].includes(x.action)));
});
