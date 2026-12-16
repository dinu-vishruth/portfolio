import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceTraversal,CLIMB} from '../src/player/traversal.ts';
import {advanceMotion,freshMotion} from '../src/player/movement.ts';
import {advanceCarry,freshCarry} from '../src/animation/effort.ts';
import {initialContacts,WALL_CONTACT} from '../src/player/climbContacts.ts';
import {locomotionIntent} from '../src/animation/locomotion.ts';
import {useGame} from '../src/game/store.ts';
import {runtime} from '../src/game/runtime.ts';
import {freshMission} from '../src/mission/progress.ts';
const idle={x:0,z:0,sprint:false,jumpQueued:false};

test('timber pickup with insufficient clearance explains the adjustment and succeeds after making room',()=>{
  useGame.getState().replay();useGame.setState({state:'EXPLORING',level:'MISSION',mission:{...freshMission(),journalRead:true},quickOpen:false,journalSection:null,traversal:null,placement:null});
  runtime.player.position={x:.12,y:.905,z:10.7};runtime.player.grounded=true;
  try{
    runtime.carry.canLift=()=>false;assert.equal(useGame.getState().takeTimber(),false);
    assert.equal(useGame.getState().mission.timberCollected,false);assert.match(useGame.getState().timberMessage,/make room/);
    runtime.carry.canLift=()=>true;assert.equal(useGame.getState().takeTimber(),true);assert.equal(useGame.getState().timberMessage,'');
  }finally{runtime.carry.canLift=null;useGame.getState().replay();}
});

test('precision carrying holds the chosen facing for deliberate sideways clearance while ordinary walking still turns',()=>{
  const m=freshMotion();m.grounded=true;m.yaw=Math.PI/2;
  for(let i=0;i<60;i++)advanceMotion(m,{...idle,z:-1,walk:true,loadMass:42},0,1/60);
  assert.equal(m.yaw,Math.PI/2);assert.equal(-m.velocity.z,1.45);
  for(let i=0;i<30;i++)advanceMotion(m,{...idle,z:-1,walk:true,loadMass:0},0,1/60);
  assert(Math.abs(m.yaw)<.01,'The carrying modifier must not lock unloaded heading');
});

test('heavy timber limits sprint/jump and introduces a slower acceleration without affecting unloaded movement',()=>{
  const loaded=freshMotion(),free=freshMotion();loaded.grounded=free.grounded=true;
  advanceMotion(loaded,{...idle,z:-1,sprint:true,loadMass:42},0,1/60);advanceMotion(free,{...idle,z:-1,sprint:true},0,1/60);
  assert(Math.abs(loaded.velocity.z)<Math.abs(free.velocity.z));
  for(let i=0;i<180;i++)advanceMotion(loaded,{...idle,z:-1,sprint:true,loadMass:42},0,1/60);
  assert(Math.abs(loaded.velocity.z)>2.4&&Math.abs(loaded.velocity.z)<2.6);
  advanceMotion(loaded,{...idle,jumpQueued:true,loadMass:42},0,1/60);assert(loaded.velocity.y<=0);
  advanceMotion(free,{...idle,jumpQueued:true},0,1/60);assert(free.velocity.y>0);
});

test('walking starts promptly and turns remain responsive with and without a two-handed load',()=>{
  for(const [loadMass,speed,turnDeadline] of [[0,3.95,.10],[42,2.5,.18]]){
    const m=freshMotion();m.grounded=true;
    for(let i=0;i<(loadMass?9:6);i++)advanceMotion(m,{...idle,z:-1,loadMass},0,1/60);
    assert(-m.velocity.z>=speed*.9,'Walking should reach 90% speed within 100 ms unladen or 150 ms carrying');
    assert(-m.velocity.z<=speed,'A quick start must not overshoot its movement speed');
    let prior=m.yaw;
    for(let i=0;i<Math.floor(turnDeadline*60);i++){
      advanceMotion(m,{...idle,z:-1,loadMass},Math.PI/2,1/60);
      assert(m.yaw>prior&&m.yaw<Math.PI/2,'Turning must remain smooth without snapping or overshooting');prior=m.yaw;
    }
    assert(Math.abs(m.yaw-Math.PI/2)<Math.PI/20,'A quarter turn should reach 90% of its heading promptly');
  }
});

test('placing timber immediately restores normal travel response, sprint and jump',()=>{
  const m=freshMotion();m.grounded=true;
  for(let i=0;i<60;i++)advanceMotion(m,{...idle,z:-1,loadMass:42},0,1/60);
  for(let i=0;i<60;i++)advanceMotion(m,{...idle,z:-1,sprint:true,loadMass:0},0,1/60);
  assert.equal(-m.velocity.z,6.2);
  advanceMotion(m,{...idle,jumpQueued:true,loadMass:0},0,1/60);assert(m.velocity.y>0);
});

test('climb entry approaches the wall continuously instead of snapping the capsule to its attachment',()=>{
  const from={x:-7.8,y:4.905,z:-22.15};let t={kind:'climb',position:from,entry:{from,elapsed:0}},previous=from;
  for(let i=0;i<20;i++){const next=advanceTraversal(t,idle,1/60);assert(Math.hypot(next.position.x-previous.x,next.position.y-previous.y,next.position.z-previous.z)<.06);previous=next.position;t=next.traversal;}
  assert(Math.abs(previous.z-CLIMB.z)<1e-8);assert.equal(t.entry,undefined);
});

test('wall climb maintains three planted world contacts while the free limb transfers',()=>{
  let t={kind:'climb',position:{x:CLIMB.x,y:CLIMB.foot,z:CLIMB.z}},supportedFrames=0;
  for(let i=0;i<150&&t.kind==='climb';i++){
    const before=t,step=advanceTraversal(t,{...idle,z:-1},1/60);t=step.traversal;
    if(before.contacts&&t.kind==='climb'&&before.plan?.cycle===t.plan?.cycle){
      const a=[...before.contacts.hands,...before.contacts.feet],b=[...t.contacts.hands,...t.contacts.feet];
      const still=a.filter((p,k)=>Math.hypot(p.x-b[k].x,p.y-b[k].y,p.z-b[k].z)<1e-8).length;
      assert(still>=3,`Only ${still} planted contacts`);supportedFrames++;
    }
  }
  assert(supportedFrames>30);
});

test('stopping climb freezes both the body and its contact targets, and contact motion resumes with input',()=>{
  let t={kind:'climb',position:{x:CLIMB.x,y:CLIMB.foot,z:CLIMB.z}};
  for(let i=0;i<31;i++)t=advanceTraversal(t,{...idle,z:-1},1/60).traversal;
  const stopped=structuredClone(t);for(let i=0;i<60;i++)t=advanceTraversal(t,idle,1/60).traversal;
  assert.deepEqual(t,stopped);for(let i=0;i<30;i++)t=advanceTraversal(t,{...idle,z:-1},1/60).traversal;assert.notDeepEqual(t,stopped);
});

test('two-handed load response remains bounded through start/stop/turn and settles without persistent oscillation',()=>{
  let s=freshCarry();for(let i=0;i<120;i++){s=advanceCarry(s,i<60?1.65:0,i<60?.8:1.3,1/60);assert(Math.abs(s.pitch)<.06&&Math.abs(s.roll)<.08);}
  for(let i=0;i<180;i++)s=advanceCarry(s,0,1.3,1/60);
  assert(Math.abs(s.pitch)<.0001&&Math.abs(s.roll)<.0001);assert.equal(advanceCarry(s,5,8,0),s);
});

test('initial hands sit on the staggered pale ledges and carrying keeps both hands occupied while reading',()=>{
  const c=initialContacts(CLIMB.x);
  assert.equal(c.hands[1].y,5.295);assert(c.hands[1].x>=-7.48&&c.hands[1].x<=-6.86);
  assert.equal(c.hands[0].z,WALL_CONTACT.handZ);
  const intent=locomotionIntent({state:'EXPLORING',journal:true,quick:false,placement:false,carrying:true,traversal:null,movement:'WALKING',grounded:true,speed:1.66,inspecting:false});
  assert.equal(intent.state,'carry');assert.equal(intent.speed,0);
});
