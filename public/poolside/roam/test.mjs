import {test} from 'node:test';
import assert from 'node:assert/strict';
import {move,valid,duration,follow,home,spots} from './src/walk.js';
const player=([x,z,yaw,pitch])=>({x,z,yaw,pitch});
test('holding forward walks past both tables and the last lounger',()=>{
 const p=player(home);
 for(let i=0;i<210;i++){move(p,.1,0);assert.ok(valid(p.x,p.z))}
 assert.ok(p.z < -16);
});
test('loop remains on the deck and pool path',()=>{
 for(let t=0;t<duration;t+=.01)assert.ok(valid(...follow(t)),'invalid pose '+t);
 assert.deepEqual(follow(duration+1),home);
 assert.ok(follow(22)[0]>10);
 for(const pose of Object.values(spots))assert.ok(valid(...pose));
});
test('crossing from the garden to the deck, then heading to the pool edge',()=>{
 const p=player(spots.Garden);move(p,9,0);assert.ok(p.x>.7);move(p,8,0);
 assert.ok(p.x<2&&p.x>1.8);
});
test('an extended swipe cannot pass through a table, a hedge or a pond',()=>{
 for(const [x,z,yaw,check] of [[0,3,0,p=>p.z>.7],[11,2,90,p=>p.x<12.7],[-8,-3,90,p=>p.x< -7.5]]){
  const p={x,z,yaw};move(p,35,0);assert.ok(check(p));
 }
});
test('walk out to the shore and return through the same passage',()=>{
 const p=player(spots.Shore);p.yaw=-90;move(p,6,0);assert.ok(p.x<12);
 move(p,-6,0);assert.ok(Math.abs(p.x-17.3)<1e-5);
});
